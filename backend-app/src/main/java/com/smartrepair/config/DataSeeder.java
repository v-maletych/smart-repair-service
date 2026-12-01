package com.smartrepair.config;

import com.smartrepair.device.Device;
import com.smartrepair.device.DeviceRepository;
import com.smartrepair.device.DeviceType;
import com.smartrepair.diagnostic.Diagnostic;
import com.smartrepair.diagnostic.DiagnosticRepository;
import com.smartrepair.diagnostic.FaultCategory;
import com.smartrepair.estimate.*;
import com.smartrepair.operation.OperationStatus;
import com.smartrepair.operation.RepairOperation;
import com.smartrepair.operation.RepairOperationRepository;
import com.smartrepair.part.Part;
import com.smartrepair.part.PartRepository;
import com.smartrepair.request.*;
import com.smartrepair.user.Role;
import com.smartrepair.user.User;
import com.smartrepair.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.Year;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Random;

/**
 * Admin account is created in every profile (technical role must exist).
 * Demo data (technicians, clients, parts, historical repairs for analytics) only in the "dev" profile.
 * Idempotent: runs only when the corresponding accounts are missing.
 */
@Component
@RequiredArgsConstructor
public class DataSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final Environment env;
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final DeviceRepository devices;
    private final PartRepository parts;
    private final RepairRequestRepository requests;
    private final StatusHistoryRepository history;
    private final DiagnosticRepository diagnostics;
    private final RepairOperationRepository operations;
    private final EstimateRepository estimates;
    private final ApprovalRepository approvals;

    @Value("${app.admin.email:admin@repair.local}")
    private String adminEmail;
    @Value("${app.admin.password:Admin123!}")
    private String adminPassword;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!users.existsByEmailIgnoreCase(adminEmail)) {
            users.save(new User(adminEmail, encoder.encode(adminPassword), "Системний адміністратор", null, Role.ADMIN));
            log.info("Created admin account {}", adminEmail);
        }
        if (env.acceptsProfiles(Profiles.of("dev")) && !users.existsByEmailIgnoreCase("tech@repair.local")) {
            seedDemoData();
            log.info("Demo data created (dev profile)");
        }
    }

    private void seedDemoData() {
        User tech = user("tech@repair.local", "Tech123!", "Іван Майстренко", "+380501112233", Role.TECHNICIAN);
        User tech2 = user("tech2@repair.local", "Tech123!", "Олег Паяльник", "+380502223344", Role.TECHNICIAN);
        User client = user("client@repair.local", "Client123!", "Олена Петренко", "+380671234567", Role.CLIENT);
        User client2 = user("client2@repair.local", "Client123!", "Микола Коваль", "+380931234567", Role.CLIENT);

        List<Part> stock = List.of(
                part("SCR-IP13", "Дисплей iPhone 13 (OLED)", "iPhone 13", "3200", 6),
                part("BAT-IP13", "Акумулятор iPhone 13", "iPhone 13", "1100", 10),
                part("LT-013", "Роз'єм Lightning", "iPhone 11-14", "450", 15),
                part("SCR-S22", "Дисплей Samsung S22", "Galaxy S22", "4100", 3),
                part("BAT-S22", "Акумулятор Samsung S22", "Galaxy S22", "950", 8),
                part("USBC-UNI", "Роз'єм USB-C універсальний", "Android", "300", 25),
                part("KB-T14", "Клавіатура Lenovo T14", "ThinkPad T14", "1800", 4),
                part("SSD-512", "SSD NVMe 512 ГБ", "Laptop/PC", "1900", 7),
                part("FAN-LAP", "Кулер ноутбука", "Laptop", "600", 9),
                part("TP-PS5", "Термопаста + прокладки PS5", "PlayStation 5", "350", 20));

        List<Device> clientDevices = List.of(
                device(client, DeviceType.PHONE, "Apple", "iPhone 13", "F2LX12345"),
                device(client, DeviceType.LAPTOP, "Lenovo", "ThinkPad T14", "PF3ABCD"),
                device(client2, DeviceType.PHONE, "Samsung", "Galaxy S22", "R58N1234"),
                device(client2, DeviceType.CONSOLE, "Sony", "PlayStation 5", "CFI-1216A"));

        // Historical completed repairs for failure analytics (deterministic).
        Random rnd = new Random(42);
        FaultCategory[] cats = {FaultCategory.SCREEN, FaultCategory.SCREEN, FaultCategory.BATTERY, FaultCategory.BATTERY,
                FaultCategory.POWER, FaultCategory.SOFTWARE, FaultCategory.WATER_DAMAGE, FaultCategory.KEYBOARD,
                FaultCategory.MOTHERBOARD, FaultCategory.CAMERA};
        String[][] models = {{"Apple", "iPhone 12"}, {"Apple", "iPhone 13"}, {"Samsung", "Galaxy S21"},
                {"Xiaomi", "Redmi Note 11"}, {"Lenovo", "IdeaPad 5"}, {"HP", "Pavilion 15"}, {"Apple", "MacBook Air M1"},
                {"Sony", "PlayStation 5"}};
        DeviceType[] types = {DeviceType.PHONE, DeviceType.PHONE, DeviceType.PHONE, DeviceType.PHONE,
                DeviceType.LAPTOP, DeviceType.LAPTOP, DeviceType.LAPTOP, DeviceType.CONSOLE};
        for (int i = 0; i < 24; i++) {
            int m = rnd.nextInt(models.length);
            User owner = i % 2 == 0 ? client : client2;
            Device d = device(owner, types[m], models[m][0], models[m][1], "SN" + (1000 + i));
            Instant created = Instant.now().minus(10 + rnd.nextInt(170), ChronoUnit.DAYS);
            boolean rejected = i % 7 == 3;
            historical(d, i % 3 == 0 ? tech2 : tech, cats[rnd.nextInt(cats.length)], created,
                    stock.get(rnd.nextInt(stock.size())), rejected, rnd);
        }

        // Live requests for demo of the workflow.
        RepairRequest submitted = request(clientDevices.get(1), "Не працюють клавіші E, R, T після потрапляння кави",
                Instant.now().minus(2, ChronoUnit.HOURS));
        addHistory(submitted, null, RequestStatus.SUBMITTED, client, submitted.getCreatedAt());

        RepairRequest awaiting = request(clientDevices.get(0), "Телефон не заряджається, кабель хитається в роз'ємі",
                Instant.now().minus(1, ChronoUnit.DAYS));
        awaiting.setTechnician(tech);
        Instant t0 = awaiting.getCreatedAt();
        addHistory(awaiting, null, RequestStatus.SUBMITTED, client, t0);
        addHistory(awaiting, RequestStatus.SUBMITTED, RequestStatus.ACCEPTED, tech, t0.plus(1, ChronoUnit.HOURS));
        addHistory(awaiting, RequestStatus.ACCEPTED, RequestStatus.DIAGNOSING, tech, t0.plus(2, ChronoUnit.HOURS));
        addHistory(awaiting, RequestStatus.DIAGNOSING, RequestStatus.AWAITING_APPROVAL, tech, t0.plus(3, ChronoUnit.HOURS));
        awaiting.setStatus(RequestStatus.AWAITING_APPROVAL);
        diagnostic(awaiting, tech, FaultCategory.POWER, "Пошкоджено роз'єм Lightning, окислення контактів",
                "Замінити роз'єм живлення");
        RepairOperation op = operation(awaiting, "Заміна роз'єму Lightning", "600", 60, OperationStatus.PLANNED, null);
        Estimate e = new Estimate();
        e.setRequest(awaiting);
        e.setVersionNo(1);
        e.setEstimatedDays(2);
        e.setCreatedBy(tech);
        e.addItem(EstimateItem.labor(op));
        e.addItem(EstimateItem.part(stock.get(2), 1));
        e.recalculate();
        e.setStatus(EstimateStatus.SENT);
        e.setSentAt(t0.plus(3, ChronoUnit.HOURS));
        estimates.save(e);

        RepairRequest r3 = request(clientDevices.get(2), "Розбитий екран після падіння, сенсор працює частково",
                Instant.now().minus(30, ChronoUnit.MINUTES));
        addHistory(r3, null, RequestStatus.SUBMITTED, client2, r3.getCreatedAt());
    }

    private void historical(Device d, User tech, FaultCategory cat, Instant created, Part part, boolean rejected,
                            Random rnd) {
        RepairRequest r = request(d, "Несправність: " + cat.name().toLowerCase().replace('_', ' ') + ", потрібна перевірка",
                created);
        r.setTechnician(tech);
        Instant t = created;
        addHistory(r, null, RequestStatus.SUBMITTED, d.getClient(), t);
        addHistory(r, RequestStatus.SUBMITTED, RequestStatus.ACCEPTED, tech, t = t.plus(2, ChronoUnit.HOURS));
        addHistory(r, RequestStatus.ACCEPTED, RequestStatus.DIAGNOSING, tech, t = t.plus(3, ChronoUnit.HOURS));
        diagnostic(r, tech, cat, "Виявлено несправність категорії " + cat.name(), "Рекомендовано ремонт");
        RepairOperation op = operation(r, "Ремонт: " + cat.name().toLowerCase(), String.valueOf(400 + rnd.nextInt(8) * 100),
                60 + rnd.nextInt(4) * 30, rejected ? OperationStatus.PLANNED : OperationStatus.DONE,
                rejected ? null : t.plus(20, ChronoUnit.HOURS));
        Estimate e = new Estimate();
        e.setRequest(r);
        e.setVersionNo(1);
        e.setEstimatedDays(1 + rnd.nextInt(4));
        e.setCreatedBy(tech);
        e.setCreatedAt(t.plus(4, ChronoUnit.HOURS));
        e.addItem(EstimateItem.labor(op));
        e.addItem(EstimateItem.part(part, 1));
        e.recalculate();
        e.setSentAt(t = t.plus(5, ChronoUnit.HOURS));
        addHistory(r, RequestStatus.DIAGNOSING, RequestStatus.AWAITING_APPROVAL, tech, t);
        Approval a = new Approval();
        a.setEstimate(e);
        a.setClient(d.getClient());
        a.setDecidedAt(t = t.plus(3, ChronoUnit.HOURS));
        if (rejected) {
            e.setStatus(EstimateStatus.REJECTED);
            a.setDecision(Decision.REJECTED);
            a.setComment("Занадто дорого");
            estimates.save(e);
            approvals.save(a);
            addHistory(r, RequestStatus.AWAITING_APPROVAL, RequestStatus.REJECTED, d.getClient(), t);
            addHistory(r, RequestStatus.REJECTED, RequestStatus.CLOSED_UNREPAIRED, tech, t = t.plus(1, ChronoUnit.HOURS));
            r.setStatus(RequestStatus.CLOSED_UNREPAIRED);
            r.setCompletedAt(t);
            return;
        }
        e.setStatus(EstimateStatus.APPROVED);
        a.setDecision(Decision.APPROVED);
        a.setApprovedAmount(e.getTotalAmount());
        estimates.save(e);
        approvals.save(a);
        addHistory(r, RequestStatus.AWAITING_APPROVAL, RequestStatus.APPROVED, d.getClient(), t);
        addHistory(r, RequestStatus.APPROVED, RequestStatus.IN_REPAIR, tech, t = t.plus(2, ChronoUnit.HOURS));
        addHistory(r, RequestStatus.IN_REPAIR, RequestStatus.READY, tech, t = t.plus(10 + rnd.nextInt(30), ChronoUnit.HOURS));
        addHistory(r, RequestStatus.READY, RequestStatus.COMPLETED, tech, t = t.plus(5 + rnd.nextInt(20), ChronoUnit.HOURS));
        r.setStatus(RequestStatus.COMPLETED);
        r.setCompletedAt(t);
        r.setUpdatedAt(t);
    }

    private User user(String email, String password, String name, String phone, Role role) {
        return users.save(new User(email, encoder.encode(password), name, phone, role));
    }

    private Part part(String sku, String name, String compat, String price, int stock) {
        Part p = new Part();
        p.setSku(sku);
        p.setName(name);
        p.setCompatibleWith(compat);
        p.setUnitPrice(new BigDecimal(price));
        p.setStockQuantity(stock);
        return parts.save(p);
    }

    private Device device(User owner, DeviceType type, String brand, String model, String serial) {
        Device d = new Device();
        d.setClient(owner);
        d.setDeviceType(type);
        d.setBrand(brand);
        d.setModel(model);
        d.setSerialNumber(serial);
        return devices.save(d);
    }

    private RepairRequest request(Device d, String problem, Instant created) {
        RepairRequest r = new RepairRequest();
        r.setNumber("SR-%d-%06d".formatted(Year.now().getValue(), requests.nextNumber()));
        r.setClient(d.getClient());
        r.setDevice(d);
        r.setProblemDescription(problem);
        r.setContactPreference(ContactPreference.APP);
        r.setCreatedAt(created);
        r.setUpdatedAt(created);
        return requests.save(r);
    }

    private void addHistory(RepairRequest r, RequestStatus from, RequestStatus to, User by, Instant at) {
        StatusHistory h = new StatusHistory();
        h.setRequest(r);
        h.setFromStatus(from);
        h.setToStatus(to);
        h.setChangedBy(by);
        h.setChangedAt(at);
        history.save(h);
    }

    private void diagnostic(RepairRequest r, User tech, FaultCategory cat, String findings, String rec) {
        Diagnostic d = new Diagnostic();
        d.setRequest(r);
        d.setTechnician(tech);
        d.setFaultCategory(cat);
        d.setFindings(findings);
        d.setRecommendations(rec);
        diagnostics.save(d);
    }

    private RepairOperation operation(RepairRequest r, String name, String cost, int minutes, OperationStatus status,
                                      Instant doneAt) {
        RepairOperation op = new RepairOperation();
        op.setRequest(r);
        op.setName(name);
        op.setLaborCost(new BigDecimal(cost));
        op.setDurationMinutes(minutes);
        op.setStatus(status);
        op.setDoneAt(doneAt);
        return operations.save(op);
    }

}
