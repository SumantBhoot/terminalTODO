import { AppError, ERROR_CODES } from "../errorHandler/errorHandler.js";
import { decodeURL } from "./decodeURL.js";
import { getTodo } from "./getTodos.js";

export async function validateApiRoute(req) {
    const url = req.url;
    const msg = "No such api route exists";
    const notFoundError = new AppError(msg, { errorCode: ERROR_CODES.NOT_FOUND });

    // Can change this later maybe /api for something like api health check
    if (url === "/api") {
        throw notFoundError
    }
    if (!url.startsWith("/api/")) {
        console.error("non-api route in validateApiRoute func!");
        throw notFoundError
    }

    // passed decodedUrl with req so keep main and id too in it
    const decodedUrl = decodeURL(url);
    const segments = decodedUrl.pathname.split("/").slice(1);
    if (segments.length > 3) {
        throw notFoundError
    }

    
    const main = segments[1];
    decodedUrl.main = main;
    if (main === "todos") {
        if (segments.length === 3) {
            const todoId = segments[2];
            if (!(await getTodo(todoId))) {
                throw notFoundError
            }
            decodedUrl.id = todoId
        }
    } else if (
        segments.length !== 2 ||
        !(main === "stats" || main === "events")
    ) {
        throw notFoundError
    }

    // passing decodedUrl forward with req
    // console.log(url, req.method, decodedUrl)
    req.decodedUrl = decodedUrl;
}
