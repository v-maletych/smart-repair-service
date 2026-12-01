package com.smartrepair.common;

/** 403 — authenticated user is not allowed to perform this operation. */
public class ForbiddenException extends RuntimeException {
    public ForbiddenException(String message) { super(message); }
}
