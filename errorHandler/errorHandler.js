import { sendApiResponse } from "../sendApiResponse"

export const ERROR_CODES = {
    INVALID_JSON: "INVALID_JSON",
    VALIDATION: "VALIDATION",
    NOT_FOUND: "NOT_FOUND",
    METHOD_NOT_ALLOWED: "METHOD_NOT_ALLOWED",
    PAYLOAD_TOO_LARGE: "PAYLOAD_TOO_LARGE",
    UNSUPPORTED_MEDIA_TYPE: "UNSUPPORTED_MEDIA_TYPE",
    INTERNAL: "INTERNAL",
}

const ERRORS = {
    INVALID_JSON: {
        statusCode: 400,
        errorCode: "INVALID_JSON",
        message: 'The request body contains invalid JSON.',
    },
    VALIDATION: {
        statusCode: 400,
        errorCode: "VALIDATION",
        message: 'The request body is missing required fields or contains invalid data.',
        // fields: {

        // } TODO
    },
    NOT_FOUND: {
        statusCode: 404,
        errorCode: "NOT_FOUND",
        message: 'The requested resource was not found.',
    },
    METHOD_NOT_ALLOWED: {
        statusCode: 405,
        errorCode: "METHOD_NOT_ALLOWED",
        message: 'The HTTP method used is not allowed for the requested resource.',
    },
    PAYLOAD_TOO_LARGE: {
        statusCode: 413,
        errorCode: "PAYLOAD_TOO_LARGE",
        message: 'The request payload is too large.',
    },
    UNSUPPORTED_MEDIA_TYPE: {
        statusCode: 415,
        errorCode: "UNSUPPORTED_MEDIA_TYPE",
        message: 'The request content type is not supported.',
    },
    INTERNAL: {
        statusCode: 500,
        errorCode: "INTERNAL",
        message: 'An internal server error occurred.',
    },
}


export function handleError(res, errorCode, field = '') {
    const error = ERRORS[errorCode]
    // if (error.errorCode === "VALIDATION") {
    //      TODO
    // }
    sendApiResponse(
        res,
        JSON.stringify({
            "error": {
                "code": errorCode,
                "message": error.message,
                // "field" is only present on VALIDATION errors that concern a single field.
            }
        }),
        error.statusCode
    )
}