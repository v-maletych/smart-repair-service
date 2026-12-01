package com.smartrepair;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Integration tests on a real PostgreSQL (Testcontainers). Test names reference test cases from docs/13-test-cases.md.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Testcontainers
class RepairWorkflowIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;

    String admin, tech, tech2, client, otherClient;
    long partId;

    @BeforeEach
    void setUp() throws Exception {
        admin = token("admin@repair.local", "Admin123!");
        tech = createTechnician();
        tech2 = createTechnician();
        client = register();
        otherClient = register();
        partId = body(perform(post("/api/parts"), admin, """
                {"sku":"P-%s","name":"Display","unitPrice":1000,"stockQuantity":2}
                """.formatted(UUID.randomUUID().toString().substring(0, 8))).andExpect(status().isCreated()))
                .get("id").asLong();
    }

    // ------------------------------------------------------------------ happy path

    @Test
    @DisplayName("TC-32 full process: SUBMITTED → … → COMPLETED, parts reserved then written off")
    void fullWorkflow() throws Exception {
        long requestId = createRequest(client);

        perform(post("/api/requests/" + requestId + "/accept"), tech, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("ACCEPTED"));
        perform(post("/api/requests/" + requestId + "/start-diagnostics"), tech, null)
                .andExpect(jsonPath("$.status").value("DIAGNOSING"));
        perform(put("/api/requests/" + requestId + "/diagnostic"), tech,
                "{\"faultCategory\":\"SCREEN\",\"findings\":\"Broken OLED panel\"}").andExpect(status().isOk());
        perform(post("/api/requests/" + requestId + "/operations"), tech,
                "{\"name\":\"Replace display\",\"laborCost\":500,\"durationMinutes\":60}").andExpect(status().isCreated());
        JsonNode est = body(perform(post("/api/requests/" + requestId + "/estimates"), tech,
                "{\"estimatedDays\":2,\"parts\":[{\"partId\":" + partId + ",\"quantity\":2}]}")
                .andExpect(status().isCreated()));
        assertThat(est.get("totalAmount").decimalValue()).isEqualByComparingTo("2500");
        long estimateId = est.get("id").asLong();

        perform(post("/api/estimates/" + estimateId + "/send"), tech, null).andExpect(status().isOk());
        perform(post("/api/estimates/" + estimateId + "/approve"), client, null).andExpect(status().isOk());
        assertThat(part().get("reservedQuantity").asInt()).isEqualTo(2);

        perform(post("/api/requests/" + requestId + "/start-repair"), tech, null)
                .andExpect(jsonPath("$.status").value("IN_REPAIR"));
        long opId = body(perform(get("/api/requests/" + requestId), tech, null)).get("operations").get(0).get("id").asLong();
        perform(post("/api/requests/" + requestId + "/ready"), tech, null).andExpect(status().isUnprocessableEntity());
        perform(post("/api/requests/" + requestId + "/operations/" + opId + "/done"), tech, null).andExpect(status().isOk());
        perform(post("/api/requests/" + requestId + "/ready"), tech, null).andExpect(jsonPath("$.status").value("READY"));
        perform(post("/api/requests/" + requestId + "/complete"), tech, null)
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        JsonNode part = part();
        assertThat(part.get("stockQuantity").asInt()).isZero();
        assertThat(part.get("reservedQuantity").asInt()).isZero();
        assertThat(body(perform(get("/api/requests/" + requestId + "/history"), client, null)).size()).isEqualTo(8);
        assertThat(body(perform(get("/api/notifications/unread-count"), client, null)).get("count").asInt())
                .isEqualTo(6); // ACCEPTED, DIAGNOSING, estimate sent, IN_REPAIR, READY, COMPLETED
    }

    // ------------------------------------------------------------------ negative cases

    @Test
    @DisplayName("TC-06 request without token → 401")
    void noToken() throws Exception {
        mvc.perform(get("/api/requests")).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    @DisplayName("TC-07 weak password → 400 with field error")
    void weakPassword() throws Exception {
        perform(post("/api/auth/register"), null, "{\"email\":\"w@x.io\",\"password\":\"12345\",\"fullName\":\"Weak\"}")
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors[0].field").value("password"));
    }

    @Test
    @DisplayName("TC-13 client cannot accept a request → 403")
    void clientCannotAccept() throws Exception {
        long id = createRequest(client);
        perform(post("/api/requests/" + id + "/accept"), client, null).andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("TC-15 / NFR-12 other technician and other client cannot access the request → 404")
    void dataLevelAccess() throws Exception {
        long id = createRequest(client);
        perform(post("/api/requests/" + id + "/accept"), tech, null).andExpect(status().isOk());
        perform(get("/api/requests/" + id), tech2, null).andExpect(status().isNotFound());
        perform(get("/api/requests/" + id), otherClient, null).andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("TC-22 repair cannot start before client approval → 409")
    void repairBeforeApproval() throws Exception {
        long id = requestAwaitingApproval(1).requestId;
        perform(post("/api/requests/" + id + "/start-repair"), tech, null).andExpect(status().isConflict());
    }

    @Test
    @DisplayName("TC-19 client cannot approve someone else's estimate → 404")
    void foreignApproval() throws Exception {
        var s = requestAwaitingApproval(1);
        perform(post("/api/estimates/" + s.estimateId + "/approve"), otherClient, null).andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("TC-20 approval with insufficient stock → 422, status unchanged")
    void insufficientStock() throws Exception {
        var s = requestAwaitingApproval(2);
        perform(put("/api/parts/" + partId), admin,
                "{\"sku\":\"" + part().get("sku").asText() + "\",\"name\":\"Display\",\"unitPrice\":1000,\"stockQuantity\":1}")
                .andExpect(status().isOk());
        perform(post("/api/estimates/" + s.estimateId + "/approve"), client, null)
                .andExpect(status().isUnprocessableEntity());
        perform(get("/api/requests/" + s.requestId), client, null)
                .andExpect(jsonPath("$.status").value("AWAITING_APPROVAL"));
    }

    @Test
    @DisplayName("TC-21 reject requires comment; revised estimate v2 can be approved, v1 cannot")
    void rejectAndRevise() throws Exception {
        var s = requestAwaitingApproval(1);
        perform(post("/api/estimates/" + s.estimateId + "/reject"), client, "{\"comment\":\"\"}")
                .andExpect(status().isBadRequest());
        perform(post("/api/estimates/" + s.estimateId + "/reject"), client, "{\"comment\":\"Too expensive\"}")
                .andExpect(status().isOk());
        long v2 = body(perform(post("/api/requests/" + s.requestId + "/estimates"), tech,
                "{\"estimatedDays\":1,\"operationIds\":[],\"parts\":[{\"partId\":" + partId + ",\"quantity\":1}]}")
                .andExpect(jsonPath("$.versionNo").value(2))).get("id").asLong();
        perform(post("/api/estimates/" + v2 + "/send"), tech, null).andExpect(status().isOk());
        perform(post("/api/estimates/" + s.estimateId + "/approve"), client, null).andExpect(status().isConflict());
        perform(post("/api/estimates/" + v2 + "/approve"), client, null).andExpect(status().isOk());
    }

    @Test
    @DisplayName("TC-25 cancel after approval → 409; TC-26 cancel before approval → CANCELLED")
    void cancelRules() throws Exception {
        var s = requestAwaitingApproval(1);
        perform(post("/api/estimates/" + s.estimateId + "/approve"), client, null).andExpect(status().isOk());
        perform(post("/api/requests/" + s.requestId + "/cancel"), client, null).andExpect(status().isConflict());

        long other = createRequest(client);
        perform(post("/api/requests/" + other + "/cancel"), client, "{\"comment\":\"changed my mind\"}")
                .andExpect(jsonPath("$.status").value("CANCELLED"));
    }

    @Test
    @DisplayName("TC-11 non-image upload → 400; TC-10 JPEG upload → 201")
    void uploads() throws Exception {
        long id = createRequest(client);
        mvc.perform(multipart("/api/requests/" + id + "/attachments")
                        .file(new MockMultipartFile("file", "x.exe", "image/jpeg", "MZ-binary".getBytes()))
                        .header("Authorization", "Bearer " + client))
                .andExpect(status().isBadRequest());
        mvc.perform(multipart("/api/requests/" + id + "/attachments")
                        .file(new MockMultipartFile("file", "p.jpg", "image/jpeg",
                                new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0x00, 0x01}))
                        .header("Authorization", "Bearer " + client))
                .andExpect(status().isCreated());
    }

    @Test
    @DisplayName("TC-31 blocked user: token rejected and login refused")
    void blockedUser() throws Exception {
        String email = "blk" + UUID.randomUUID() + "@test.io";
        String t = body(perform(post("/api/auth/register"), null,
                "{\"email\":\"" + email + "\",\"password\":\"Passw0rd\",\"fullName\":\"Blocked\"}")).get("token").asText();
        long uid = body(perform(get("/api/users/me"), t, null)).get("id").asLong();
        perform(patch("/api/admin/users/" + uid + "/active"), admin, "{\"active\":false}").andExpect(status().isOk());
        perform(get("/api/users/me"), t, null).andExpect(status().isUnauthorized());
        perform(post("/api/auth/login"), null, "{\"email\":\"" + email + "\",\"password\":\"Passw0rd\"}")
                .andExpect(status().isUnauthorized());
    }

    // ------------------------------------------------------------------ helpers

    record Setup(long requestId, long estimateId) {}

    private Setup requestAwaitingApproval(int partQty) throws Exception {
        long id = createRequest(client);
        perform(post("/api/requests/" + id + "/accept"), tech, null).andExpect(status().isOk());
        perform(post("/api/requests/" + id + "/start-diagnostics"), tech, null).andExpect(status().isOk());
        perform(put("/api/requests/" + id + "/diagnostic"), tech,
                "{\"faultCategory\":\"BATTERY\",\"findings\":\"Battery swollen\"}").andExpect(status().isOk());
        long est = body(perform(post("/api/requests/" + id + "/estimates"), tech,
                "{\"estimatedDays\":1,\"parts\":[{\"partId\":" + partId + ",\"quantity\":" + partQty + "}]}")
                .andExpect(status().isCreated())).get("id").asLong();
        perform(post("/api/estimates/" + est + "/send"), tech, null).andExpect(status().isOk());
        return new Setup(id, est);
    }

    private long createRequest(String token) throws Exception {
        long deviceId = body(perform(post("/api/devices"), token,
                "{\"deviceType\":\"PHONE\",\"brand\":\"Apple\",\"model\":\"iPhone 13\"}")
                .andExpect(status().isCreated())).get("id").asLong();
        return body(perform(post("/api/requests"), token,
                "{\"deviceId\":" + deviceId + ",\"problemDescription\":\"Screen is broken after a fall\"}")
                .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("SUBMITTED"))).get("id").asLong();
    }

    private JsonNode part() throws Exception {
        return body(perform(get("/api/parts?size=100"), admin, null)).get("content").findParents("id").stream()
                .filter(n -> n.get("id").asLong() == partId).findFirst().orElseThrow();
    }

    private String register() throws Exception {
        return body(perform(post("/api/auth/register"), null, "{\"email\":\"c" + UUID.randomUUID()
                + "@test.io\",\"password\":\"Passw0rd\",\"fullName\":\"Test Client\"}")
                .andExpect(status().isCreated())).get("token").asText();
    }

    private String createTechnician() throws Exception {
        String email = "t" + UUID.randomUUID() + "@test.io";
        perform(post("/api/admin/technicians"), admin,
                "{\"email\":\"" + email + "\",\"password\":\"Passw0rd\",\"fullName\":\"Test Tech\"}")
                .andExpect(status().isCreated());
        return token(email, "Passw0rd");
    }

    private String token(String email, String password) throws Exception {
        return body(perform(post("/api/auth/login"), null,
                "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}").andExpect(status().isOk()))
                .get("token").asText();
    }

    private ResultActions perform(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder b,
                                  String token, String content) throws Exception {
        if (token != null) b.header("Authorization", "Bearer " + token);
        if (content != null) b.contentType(MediaType.APPLICATION_JSON).content(content);
        return mvc.perform(b);
    }

    private JsonNode body(ResultActions r) throws Exception {
        return json.readTree(r.andReturn().getResponse().getContentAsString());
    }
}
