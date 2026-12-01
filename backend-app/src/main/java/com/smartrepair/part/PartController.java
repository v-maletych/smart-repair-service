package com.smartrepair.part;

import com.smartrepair.common.PageResponse;
import com.smartrepair.part.PartDtos.*;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/parts")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('TECHNICIAN','ADMIN')")
@Tag(name = "Parts")
public class PartController {
    private final PartService partService;

    @GetMapping
    public PageResponse<PartDto> list(@RequestParam(required = false) String search,
                                      @RequestParam(required = false) Boolean active,
                                      @RequestParam(defaultValue = "0") int page,
                                      @RequestParam(defaultValue = "20") int size) {
        return partService.search(search, active, page, size);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PartDto create(@Valid @RequestBody SavePartRequest req) {
        return partService.create(req);
    }

    @PutMapping("/{id}")
    public PartDto update(@PathVariable Long id, @Valid @RequestBody SavePartRequest req) {
        return partService.update(id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void deactivate(@PathVariable Long id) {
        partService.deactivate(id);
    }

    @PostMapping("/{id}/activate")
    @PreAuthorize("hasRole('ADMIN')")
    public PartDto activate(@PathVariable Long id) {
        return partService.activate(id);
    }
}
