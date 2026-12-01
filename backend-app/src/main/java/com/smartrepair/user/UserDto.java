package com.smartrepair.user;

import java.time.Instant;

public record UserDto(Long id, String email, String fullName, String phone, Role role, boolean active,
                      Instant createdAt) {
    public static UserDto from(User u) {
        return new UserDto(u.getId(), u.getEmail(), u.getFullName(), u.getPhone(), u.getRole(), u.isActive(),
                u.getCreatedAt());
    }
}
