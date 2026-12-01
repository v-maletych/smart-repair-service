package com.smartrepair.user;

import com.smartrepair.common.ConflictException;
import com.smartrepair.common.NotFoundException;
import com.smartrepair.common.PageResponse;
import com.smartrepair.security.JwtService;
import com.smartrepair.user.AuthDtos.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        User user = create(req.email(), req.password(), req.fullName(), req.phone(), Role.CLIENT);
        return new AuthResponse(jwtService.generate(user), UserDto.from(user));
    }

    @Transactional
    public UserDto createTechnician(RegisterRequest req) {
        return UserDto.from(create(req.email(), req.password(), req.fullName(), req.phone(), Role.TECHNICIAN));
    }

    private User create(String email, String password, String fullName, String phone, Role role) {
        if (users.existsByEmailIgnoreCase(email.trim())) {
            throw new ConflictException("Email is already registered");
        }
        return users.save(new User(email, passwordEncoder.encode(password), fullName.trim(), phone, role));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        User user = users.findByEmailIgnoreCase(req.email().trim())
                .filter(u -> passwordEncoder.matches(req.password(), u.getPasswordHash()))
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));
        if (!user.isActive()) {
            throw new DisabledException("Account is blocked");
        }
        return new AuthResponse(jwtService.generate(user), UserDto.from(user));
    }

    @Transactional(readOnly = true)
    public UserDto get(Long id) {
        return UserDto.from(find(id));
    }

    @Transactional
    public UserDto updateProfile(Long id, UpdateProfileRequest req) {
        User user = find(id);
        user.setFullName(req.fullName().trim());
        user.setPhone(req.phone());
        return UserDto.from(user);
    }

    @Transactional
    public void changePassword(Long id, ChangePasswordRequest req) {
        User user = find(id);
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new BadCredentialsException("Current password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
    }

    @Transactional(readOnly = true)
    public PageResponse<UserDto> search(Role role, String search, int page, int size) {
        String pattern = search == null || search.isBlank() ? null : "%" + search.trim().toLowerCase() + "%";
        var pageable = PageRequest.of(page, Math.min(size, 100), Sort.by("createdAt").descending());
        return PageResponse.of(users.search(role, pattern, pageable), UserDto::from);
    }

    @Transactional
    public UserDto setActive(Long adminId, Long userId, boolean active) {
        if (adminId.equals(userId)) {
            throw new ConflictException("You cannot block your own account");
        }
        User user = find(userId);
        user.setActive(active);
        return UserDto.from(user);
    }

    public User find(Long id) {
        return users.findById(id).orElseThrow(() -> new NotFoundException("User not found"));
    }
}
