import { sendApiResponse } from "../utils/sendApiResponse.js";
import { sendResponse } from "../utils/sendResponse.js";
import fs from "node:fs/promises";
import path from "node:path";

export const ERROR_CODES = {
    INVALID_JSON: "INVALID_JSON",
    VALIDATION: "VALIDATION",
    NOT_FOUND: "NOT_FOUND",
    METHOD_NOT_ALLOWED: "METHOD_NOT_ALLOWED",
    PAYLOAD_TOO_LARGE: "PAYLOAD_TOO_LARGE",
    UNSUPPORTED_MEDIA_TYPE: "UNSUPPORTED_MEDIA_TYPE",
    INTERNAL: "INTERNAL",
};

const ERRORS = {
    INVALID_JSON: {
        statusCode: 400,
        errorCode: "INVALID_JSON",
        message: "The request body contains invalid JSON.",
    },
    VALIDATION: {
        statusCode: 400,
        errorCode: "VALIDATION",
        message:
            "The request body/url is missing required fields or contains invalid data.",
        fields: {
            text: "text is required and it can contain only 1-200 clean characters",
            status: 'status must be one of the following: "pending", "in_progress", or "done"',
            priority:
                'priority must be one of the following: "medium", "high", or "low"',
            tag: 'tag can only contain 1-20 characters from "a-z", "1-9" and "-"',
        },
    },
    NOT_FOUND: {
        statusCode: 404,
        errorCode: "NOT_FOUND",
        message: "The requested resource was not found.",
    },
    METHOD_NOT_ALLOWED: {
        statusCode: 405,
        errorCode: "METHOD_NOT_ALLOWED",
        message:
            "The HTTP method used is not allowed for the requested resource.",
    },
    PAYLOAD_TOO_LARGE: {
        statusCode: 413,
        errorCode: "PAYLOAD_TOO_LARGE",
        message: "The request payload is too large.",
    },
    UNSUPPORTED_MEDIA_TYPE: {
        statusCode: 415,
        errorCode: "UNSUPPORTED_MEDIA_TYPE",
        message:
            "The request content type is not supported. Allowed content types: 'application/json ...'",
    },
    INTERNAL: {
        statusCode: 500,
        errorCode: "INTERNAL",
        message: "An internal server error occurred.",
    },
};

const html404 = await fs.readFile(path.join("public", "404.html"));

const NON_API_ERRORS = {
    METHOD_NOT_ALLOWED: {
        statusCode: 405,
        message: "Only GET method allowed for non-api requests\n\n\n",
    },
    VALIDATION: {
        statusCode: 400,
        message: "Request url is invalid\n\n\n",
    },
    NOT_FOUND: {
        statusCode: 404,
        message: html404,
    },
    INTERNAL: {
        statusCode: 500,
        message: "Sorry, Internal Server Error\n\n\n",
    },
};

export class AppError extends Error {
    constructor(
        message,
        { errorCode, headers = {}, api = true, field = "" } = {},
    ) {
        super(message);
        this.errorCode = errorCode;
        this.headers = headers;
        this.api = api;
        this.field = field;
    }
}

export function isNotFoundErrorCode(errorCode) {
    const notFoundErrCodes = ["ENOENT", "EISDIR", "ENOTDIR"];
    return notFoundErrCodes.indexOf(errorCode) >= 0;
}

export function handleError(res, err) {
    if (!(err instanceof AppError)) {
        console.error(err);
        return handleError(
            res,
            new AppError("Unexpected Error!", {
                errorCode: ERROR_CODES.INTERNAL,
            }),
        );
    }

    const { errorCode, headers, api, field } = err;
    if (!api) {
        const error = NON_API_ERRORS[errorCode];
        return sendResponse(res, error.message, error.statusCode, {
            ...headers,
            "Content-Type":
                error.statusCode === 404
                    ? "text/html; charset=utf-8"
                    : "text/plain",
        });
    }

    const error = ERRORS[errorCode];
    const errObj = {
        code: errorCode,
        message: error.message,
    };
    // "field" is only present on VALIDATION errors that concern a single field.
    if (field) {
        errObj.field = field;
        errObj.message = error['fields'][field];
    }

    sendApiResponse(
        res,
        JSON.stringify({
            error: errObj,
        }),
        error.statusCode,
        headers,
    );
}
