import http from "node:http";
import {
    serveStatic,
    getHandler,
    postHandler,
    patchHandler,
    deleteHandler,
} from "./routeHandlers/routeHandlers.js";
import { sendResponse } from "./utils/sendResponse.js";
import { AppError, handleError, ERROR_CODES } from "./errorHandler/errorHandler.js";

const PORT = process.env.PORT || 8000;
const HOST = "127.0.0.1";
export const BASE_URL = `http://${HOST}:${PORT}`;

const server = http.createServer(async (req, res) => {
    try {
        // Static files
        if (req.url !== "/api" && !req.url.startsWith("/api/")) {
            if (req.method === "GET") {
                return await serveStatic(req, res);
            }
            throw new AppError("Only GET methods allowed for static file requests", {
                errorCode: ERROR_CODES.METHOD_NOT_ALLOWED,
                headers: { allow: "GET" },
                api: false
            })
        }


    } catch (err) {
        return handleError(res, err)
    }

    // TODO: make a route validator utility and check thru that first
    // if (validateRoute(req.url)) {
    // } else {
    // }
    // Invalid routes
    if (
        (req.url.startsWith("/api/todos") ||
            req.url.startsWith("/api/stats") ||
            req.url.startsWith("/api/events")) === false
    ) {
        return sendResponse(
            res,
            JSON.stringify({
                error: {
                    code: "NOT_FOUND",
                    message: "Wrong route bro :(",
                },
            }),
            404,
            {
                "content-type": "application/json; charset=utf-8",
                "cache-control": "no-store",
            },
        );
    }

    // /api routes
    try {
        if (req.method === "GET") {
            return await getHandler(req, res);
        }
        if (req.method === "POST") {
            return await postHandler(req, res);
        }
        if (req.method === "PATCH") {
            return await patchHandler(req, res);
        }
        if (req.method === "DELETE") {
            return await deleteHandler(req, res);
        }
    } catch (err) {}

    // Any other method
    sendResponse(
        res,
        JSON.stringify({
            error: {
                code: "METHOD_NOT_ALLOWED",
                message: "Wrong method bro :(",
            },
        }),
        405,
        {
            Allow: "GET, POST, PATCH, DELETE",
            "content-type": "application/json; charset=utf-8",
            "cache-control": "no-store",
        },
    );
});

server.listen(PORT, HOST, () => {
    console.log(`server is listening on ${BASE_URL}`);
});

server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
        console.log(
            "Port 8000 is already in use. Stop the other server or set a different PORT.",
        );
    } else {
        console.log(
            "Error occured while server was trying to listen. Error code:",
            err.code,
        );
    }
    process.exitCode = 1;
});
