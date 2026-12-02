package com.siskanri.security;

import com.siskanri.model.UserRole;

public record AuthContext(int userId, UserRole role) {}
