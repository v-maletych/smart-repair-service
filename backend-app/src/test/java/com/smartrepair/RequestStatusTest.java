package com.smartrepair;

import com.smartrepair.request.RequestStatus;
import org.junit.jupiter.api.Test;

import static com.smartrepair.request.RequestStatus.*;
import static org.assertj.core.api.Assertions.assertThat;

/** Unit test of the state machine rules (FR-33). */
class RequestStatusTest {
    @Test
    void allowedTransitions() {
        assertThat(SUBMITTED.canTransitionTo(ACCEPTED)).isTrue();
        assertThat(DIAGNOSING.canTransitionTo(AWAITING_APPROVAL)).isTrue();
        assertThat(AWAITING_APPROVAL.canTransitionTo(APPROVED)).isTrue();
        assertThat(REJECTED.canTransitionTo(AWAITING_APPROVAL)).isTrue();
        assertThat(APPROVED.canTransitionTo(IN_REPAIR)).isTrue();
        assertThat(READY.canTransitionTo(COMPLETED)).isTrue();
    }

    @Test
    void forbiddenTransitions() {
        assertThat(AWAITING_APPROVAL.canTransitionTo(IN_REPAIR)).as("no repair before approval").isFalse();
        assertThat(DIAGNOSING.canTransitionTo(IN_REPAIR)).isFalse();
        assertThat(SUBMITTED.canTransitionTo(COMPLETED)).isFalse();
        assertThat(APPROVED.canTransitionTo(CANCELLED)).as("no cancel after approval").isFalse();
        assertThat(IN_REPAIR.canTransitionTo(CANCELLED)).isFalse();
    }

    @Test
    void finalStatuses() {
        for (RequestStatus s : RequestStatus.values()) {
            assertThat(s.isFinal()).isEqualTo(s == COMPLETED || s == CANCELLED || s == CLOSED_UNREPAIRED);
        }
    }
}
