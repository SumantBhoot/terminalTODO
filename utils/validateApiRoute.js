import { AppError, ERROR_CODES } from "../errorHandler/errorHandler.js";
import { decodeURL } from "./decodeURL.js";
import { parseInteger } from "./parseInteger.js";

export async function validateApiRoute(req) {
    const pathname = req.pathname;
    const msg = "No such api route exists";
    const notFoundError = new AppError(msg, { errorCode: ERROR_CODES.NOT_FOUND });

    // Can change this later maybe /api for something like api health check
    if (pathname === "/api") {
        throw notFoundError
    }
    if (!pathname.startsWith("/api/")) {
        console.error("non-api route in validateApiRoute func!");
        throw notFoundError
    }

    // passed decodedUrl with req so keep main and id too in it
    const decodedUrl = decodeURL(req);
    const segments = decodedUrl.pathname.split("/").slice(1);
    if (segments.length > 3) {
        throw notFoundError
    }

    
    const main = segments[1];
    decodedUrl.main = main;
    if (main === "todos") {
        if (segments.length === 3) {
            let todoId = segments[2];
            try {
                todoId = parseInteger(todoId)
            }
            catch {
                // todoId errors handled later not here
            }
            decodedUrl.id = todoId
        }
    } else if (
        segments.length !== 2 ||
        !(main === "stats" || main === "events")
    ) {
        throw notFoundError
    }

    // passing decodedUrl { pathname, searchParams, main, id } forward with req
    req.decodedUrl = decodedUrl;
}
