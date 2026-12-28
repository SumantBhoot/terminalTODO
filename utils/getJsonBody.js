import { AppError, ERROR_CODES } from "../errorHandler/errorHandler.js";

export async function getJsonBody(req) {
    const MAX_BYTES = 10240;
    let contentLen = req.headers["content-length"];

    const payloadTooBigError = new AppError("Content too big", {
        errorCode: ERROR_CODES.PAYLOAD_TOO_LARGE,
    });
    if (contentLen > MAX_BYTES) {
        throw payloadTooBigError;
    }

    const validationError = new AppError("Not an object", {
        errorCode: ERROR_CODES.VALIDATION,
    });

    const invalidJsonError = new AppError("Not a valid json body", {
        errorCode: ERROR_CODES.INVALID_JSON,
    });

    req.setEncoding("utf-8");
    let obj;
    try {
        let body = "";
        contentLen = 0;
        for await (const chunk of req) {
            contentLen += Buffer.byteLength(chunk)
            if (contentLen > MAX_BYTES) {
                throw payloadTooBigError
            }
            body += chunk;
        }
        body = body.trim();
        if (!body) {
            throw new Error("Empty Body");
        }
        obj = JSON.parse(body);
    } catch (err) {
        if (err instanceof AppError) {
            throw err;
        }
        throw invalidJsonError;
    }

    if (!isValidObject(obj) || Object.keys(obj).length === 0) {
        throw validationError;
    }
    return obj;
}

function isValidObject(obj) {
    return (
        obj !== null &&
        typeof obj === "object" &&
        !Array.isArray(obj) &&
        Object.getPrototypeOf(obj) === Object.prototype
    );
}
