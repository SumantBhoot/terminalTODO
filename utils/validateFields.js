import { AppError, ERROR_CODES } from "../errorHandler/errorHandler.js";
import { cleanText } from "./cleanText.js";

export function validateFields(body, required={}) {
    /**
        text	    string	        client	    1 to 200 characters after cleaning (4.1)
        status	    string	        client	    pending, in_progress or done. Default pending
        priority	string	        client	    high, medium or low. Default medium
        tag	    string or null	    client	    1 to 20 characters from a-z, 0-9 and -. Default null
     */
    const ALLOWED_FIELDS = {
        text: {
            type: "string",
            maxLength: 200,
        },
        status: {
            type: "string",
            allowed: ["pending", "in_progress", "done"],
        },
        priority: {
            type: "string",
            allowed: ["medium", "high", "low"],
        },
        tag: {
            type: "string",
            canBeNull: true,
            maxLength: 20,
            allowed: "abcdefghijklmnopqrstuvwxyz0123456789-",
        },
    };

    const cleanBody = {};

    Object.keys(body).forEach((field) => {
        let val = body[field];
        const fieldObj =
            ALLOWED_FIELDS[
                Object.keys(ALLOWED_FIELDS).find((currKey) => currKey === field)
            ];
        if (!fieldObj) {
            throw new AppError(
                `Unknown field found in request body: ${field}`,
                {
                    errorCode: ERROR_CODES.VALIDATION,
                },
            );
        }
        if (field === "text" && typeof val === "string") {
            val = cleanText(val);
        }
        const { type, maxLength, allowed, canBeNull } = fieldObj;
        if (
            (val === null && !canBeNull) ||
            (val !== null &&
                (typeof val !== type ||
                    val.length < 1 ||
                    (maxLength && val.length > maxLength) ||
                    (allowed && !isAllowed(val, allowed))))
        ) {
            throw new AppError("Request body contains invalid data", {
                errorCode: ERROR_CODES.VALIDATION,
                field
            });
        }

        cleanBody[field] = val;
    });

    if (required["text"] && cleanBody["text"] === undefined) {
        throw new AppError("Request body must contain text field", {
            errorCode: ERROR_CODES.VALIDATION,
            field: "text",
        });
    }
    return cleanBody;
}

function isAllowed(val, allowed) {
    if (typeof allowed === "string") {
        for (const ch of val) {
            if (allowed.indexOf(ch) < 0) {
                return false;
            }
        }
        return true;
    }

    return allowed.indexOf(val) >= 0;
}
