package com.smartrepair.common;

import java.time.Instant;
import java.util.List;

public record ApiError(Instant timestamp, int status, String error, String message, String path,
                       List<FieldErrorDto> fieldErrors) {
    public record FieldErrorDto(String field, String message) {}
}
