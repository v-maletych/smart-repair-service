package com.smartrepair.common;

/** 409 — invalid state transition, duplicate or concurrent modification. */
public class ConflictException extends RuntimeException {
    public ConflictException(String message) { super(message); }
}
