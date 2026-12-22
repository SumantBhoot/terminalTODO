import { AppError, ERROR_CODES } from "../errorHandler/errorHandler.js";

export function validateApiMethods(req) {
    // todos represents routes without id, id represents todos/:id routes
    const METHODS_MAP = {
        todos: ["GET", "POST", "DELETE"],
        id: ["GET", "PATCH", "DELETE" ],
        stats: ["GET"],
        events: ["GET"],
    };

    const method = req.method;
    const { main, id } = req.decodedUrl;
    const allowedMethods = id !== undefined ? METHODS_MAP["id"] : METHODS_MAP[main]
    if (allowedMethods?.indexOf(method) < 0) {
        throw new AppError("method not allowed for the request", {
            errorCode: ERROR_CODES.METHOD_NOT_ALLOWED,
            headers: { allow: allowedMethods.join(', ') }
        })
    }
}
