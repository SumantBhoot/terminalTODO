import http from "node:http";
import { HOST, PORT, BASE_URL } from "./config.js";
import {
    serveStatic,
    getHandler,
    postHandler,
    patchHandler,
    deleteHandler,
} from "./routeHandlers/routeHandlers.js";
import { validateApiRoute } from "./utils/validateApiRoute.js";
import { validateApiMethods } from "./utils/validateApiMethods.js";
import {
    AppError,
    handleError,
    ERROR_CODES,
} from "./errorHandler/errorHandler.js";
import { getPathname } from "./utils/getPathname.js";
import { validateContentType } from "./utils/validateContentType.js";
import { getTodos } from "./utils/getTodos.js";

try {
    // for checking validity and creating todos file if does not exists in the begining
    await getTodos();
} catch (err) {
    console.error(err.message)
    process.exit(1)
}

const server = http.createServer(async (req, res) => {
    try {
        const pathname = getPathname(req.url);
        req.pathname = pathname;
        // Static files
        if (pathname !== "/api" && !pathname.startsWith("/api/")) {
            req.api = false;
            if (req.method === "GET") {
                return await serveStatic(req, res);
            }
            throw new AppError(
                "Only GET methods allowed for static file requests",
                {
                    errorCode: ERROR_CODES.METHOD_NOT_ALLOWED,
                    headers: { allow: "GET" },
                    api: false,
                },
            );
        }

        req.api = true;

        await validateApiRoute(req);

        validateApiMethods(req);

        if (req.method === "GET") {
            return await getHandler(req, res);
        }
        if (req.method === "DELETE") {
            return await deleteHandler(req, res);
        }

        validateContentType(req);

        if (req.method === "POST") {
            return await postHandler(req, res);
        }
        if (req.method === "PATCH") {
            return await patchHandler(req, res);
        }
    } catch (err) {
        return handleError(res, err);
    }
});

server.listen(PORT, HOST, () => {
    console.log(`server is listening on ${BASE_URL}`);
});

server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
        console.log(
            `Port ${PORT} is already in use. Stop the other server or set a different PORT.`,
        );
    } else {
        console.log(
            "Error occured while server was trying to listen. Error code:",
            err.code,
        );
    }
    process.exit(1)
});
