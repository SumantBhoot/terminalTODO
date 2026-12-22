import { AppError, ERROR_CODES } from "../errorHandler/errorHandler.js";

export function validateContentType(req) {
    const mainType = "application/json";
    const cType = req.headers["content-type"];
    if (!cType || cType.split(";")[0].toLowerCase() !== mainType) {
        throw new AppError("Invalid content type", {
            errorCode: ERROR_CODES.UNSUPPORTED_MEDIA_TYPE,
        });
    }
}
