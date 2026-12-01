package com.smartrepair.user;

import com.smartrepair.common.PageResponse;
import com.smartrepair.security.CurrentUser;
import com.smartrepair.user.AuthDtos.*;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin")
public class AdminController {
    private final UserService userService;
    private final CurrentUser currentUser;

    @GetMapping("/users")
    public PageResponse<UserDto> users(@RequestParam(required = false) Role role,
                                       @RequestParam(required = false) String search,
                                       @RequestParam(defaultValue = "0") int page,
                                       @RequestParam(defaultValue = "20") int size) {
        return userService.search(role, search, page, size);
    }

    @PostMapping("/technicians")
    @ResponseStatus(HttpStatus.CREATED)
    public UserDto createTechnician(@Valid @RequestBody RegisterRequest req) {
        return userService.createTechnician(req);
    }

    @PatchMapping("/users/{id}/active")
    public UserDto setActive(@PathVariable Long id, @RequestBody SetActiveRequest req) {
        return userService.setActive(currentUser.id(), id, req.active());
    }
}
