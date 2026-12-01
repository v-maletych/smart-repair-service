package com.smartrepair.user;

import com.smartrepair.security.CurrentUser;
import com.smartrepair.user.AuthDtos.*;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users/me")
@RequiredArgsConstructor
@Tag(name = "Profile")
public class UserController {
    private final UserService userService;
    private final CurrentUser currentUser;

    @GetMapping
    public UserDto me() {
        return userService.get(currentUser.id());
    }

    @PutMapping
    public UserDto update(@Valid @RequestBody UpdateProfileRequest req) {
        return userService.updateProfile(currentUser.id(), req);
    }

    @PutMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@Valid @RequestBody ChangePasswordRequest req) {
        userService.changePassword(currentUser.id(), req);
    }
}
