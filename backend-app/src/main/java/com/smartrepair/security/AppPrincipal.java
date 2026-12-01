package com.smartrepair.security;

import com.smartrepair.user.Role;

/** Authenticated user stored in the SecurityContext. */
public record AppPrincipal(Long id, String email, Role role) {
    public boolean is(Role r) { return role == r; }
}
