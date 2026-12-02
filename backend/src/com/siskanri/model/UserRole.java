package com.siskanri.model;

public enum UserRole {
    STUDENT,
    WARDEN,
    STAFF;

    public static UserRole fromString(String value) {
        return UserRole.valueOf(value.trim().toUpperCase());
    }
}
