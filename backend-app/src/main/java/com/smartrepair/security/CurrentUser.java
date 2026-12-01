package com.smartrepair.security;

import com.smartrepair.common.ForbiddenException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class CurrentUser {
    public AppPrincipal get() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof AppPrincipal p)) {
            throw new ForbiddenException("Not authenticated");
        }
        return p;
    }

    public Long id() {
        return get().id();
    }
}
