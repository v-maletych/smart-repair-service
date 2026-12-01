package com.smartrepair.request;

import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

import static java.util.Map.entry;

/** Repair request state machine. Allowed transitions are the single source of truth for the backend. */
public enum RequestStatus {
    SUBMITTED("Нова"),
    ACCEPTED("Прийнята"),
    DIAGNOSING("Діагностика"),
    AWAITING_APPROVAL("Очікує погодження"),
    APPROVED("Погоджено"),
    REJECTED("Кошторис відхилено"),
    IN_REPAIR("Ремонт"),
    READY("Готово до видачі"),
    COMPLETED("Видано"),
    CANCELLED("Скасовано"),
    CLOSED_UNREPAIRED("Закрито без ремонту");

    private final String label;

    RequestStatus(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }

    private static final Map<RequestStatus, Set<RequestStatus>> TRANSITIONS = Map.ofEntries(
            entry(SUBMITTED, EnumSet.of(ACCEPTED, CANCELLED)),
            entry(ACCEPTED, EnumSet.of(DIAGNOSING, CANCELLED)),
            entry(DIAGNOSING, EnumSet.of(AWAITING_APPROVAL, CANCELLED)),
            entry(AWAITING_APPROVAL, EnumSet.of(APPROVED, REJECTED, CANCELLED)),
            entry(REJECTED, EnumSet.of(AWAITING_APPROVAL, CLOSED_UNREPAIRED)),
            entry(APPROVED, EnumSet.of(IN_REPAIR)),
            entry(IN_REPAIR, EnumSet.of(READY)),
            entry(READY, EnumSet.of(COMPLETED)),
            entry(COMPLETED, EnumSet.noneOf(RequestStatus.class)),
            entry(CANCELLED, EnumSet.noneOf(RequestStatus.class)),
            entry(CLOSED_UNREPAIRED, EnumSet.noneOf(RequestStatus.class)));

    public boolean canTransitionTo(RequestStatus target) {
        return TRANSITIONS.get(this).contains(target);
    }

    public boolean isFinal() {
        return TRANSITIONS.get(this).isEmpty();
    }
}
