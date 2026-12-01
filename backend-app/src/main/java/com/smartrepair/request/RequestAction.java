package com.smartrepair.request;

/** Actions the current user may perform on a request — computed by the backend so UIs don't duplicate the rules. */
public enum RequestAction {
    ACCEPT, START_DIAGNOSTICS, EDIT_DIAGNOSTIC, EDIT_OPERATIONS, CREATE_ESTIMATE, SEND_ESTIMATE,
    APPROVE, REJECT, CANCEL, START_REPAIR, MARK_OPERATION_DONE, READY, COMPLETE, CLOSE_UNREPAIRED, UPLOAD_PHOTO
}
