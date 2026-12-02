package com.siskanri.model;

import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

/**
 * Enforces Siskanri's strict 8-step lifecycle state machine.
 */
public enum IssueStatus {
    OPEN,
    IN_REVIEW,
    ASSIGNED,
    IN_PROGRESS,
    AWAITING_VERIFICATION,
    RESOLVED,
    REOPENED;

    private static final Map<IssueStatus, Set<IssueStatus>> ALLOWED = new EnumMap<>(IssueStatus.class);

    static {
        ALLOWED.put(OPEN, EnumSet.of(IN_REVIEW));
        ALLOWED.put(IN_REVIEW, EnumSet.of(ASSIGNED));
        ALLOWED.put(ASSIGNED, EnumSet.of(IN_PROGRESS));
        ALLOWED.put(IN_PROGRESS, EnumSet.of(AWAITING_VERIFICATION));
        ALLOWED.put(AWAITING_VERIFICATION, EnumSet.of(RESOLVED, REOPENED));
        ALLOWED.put(REOPENED, EnumSet.of(IN_REVIEW, ASSIGNED));
        ALLOWED.put(RESOLVED, EnumSet.noneOf(IssueStatus.class));
    }

    public boolean canTransitionTo(IssueStatus target) {
        return ALLOWED.getOrDefault(this, EnumSet.noneOf(IssueStatus.class)).contains(target);
    }

    public static IssueStatus fromString(String value) {
        return IssueStatus.valueOf(value.trim().toUpperCase());
    }
}
