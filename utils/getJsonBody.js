import { AppError, ERROR_CODES } from "../errorHandler/errorHandler.js";

export async function getJsonBody(req) {
    const MAX_BYTES = 10240;
    const cLen = req.headers["content-length"];
    if (cLen > MAX_BYTES) {
        throw new AppError("Content too big", {
            errorCode: ERROR_CODES.PAYLOAD_TOO_LARGE,
        });
    }

    const validationError = new AppError("Not an object", {
            errorCode: ERROR_CODES.VALIDATION
        });

    const invalidJsonError = new AppError("Not a valid json body", {
            errorCode: ERROR_CODES.INVALID_JSON,
        });

    req.setEncoding("utf-8");
    let obj;
    try {
        let body = "";
        for await (const chunk of req) {
            body += chunk;
        }
        body = body.trim();
        if (!body) {
            throw new Error("Empty Body");
        }
        obj = JSON.parse(body);
    } catch (err) {
        throw invalidJsonError
    }

    if (!isValidObject(obj)) {
        throw validationError
    }
    if (Object.keys(obj).length === 0) {
        throw invalidJsonError
    }
    return obj;
}

function isValidObject(obj) {
    return (
        obj !== null &&
        typeof obj === 'object' &&
        !Array.isArray(obj) &&
        Object.getPrototypeOf(obj) === Object.prototype
    );
}
