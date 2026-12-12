import path from "node:path";
import fs from "node:fs/promises";
import { getContentType } from "../utils/getContentType.js";
import { BASE_URL } from "../server.js";
import { sendResponse } from "../utils/sendResponse.js";
import { parseNumber } from "../utils/parseNumber.js";
import { decodeURL } from "../utils/decodeURL.js";
import { AppError, ERROR_CODES } from "../errorHandler/errorHandler.js";

export async function serveStatic(req, res) {

    let decodedPathname;
    try {
        const url = decodeURL(req.url);
        decodedPathname = url.pathname;
    } catch (err) {
        throw new AppError(err.message, {
            errorCode: ERROR_CODES.VALIDATION,
            api: false,
        });
    }

    const filePath = path.join(
        "public",
        decodedPathname === "/" ? "index.html" : decodedPathname,
    );
    if (!filePath.startsWith("public" + path.sep)) {
        throw new AppError("Can't access files outside public", {
            errorCode: ERROR_CODES.VALIDATION,
            api: false,
        });
    }

    try {
        const content = await fs.readFile(filePath);
        const contentType = getContentType(path.extname(filePath));

        sendResponse(res, content, 200, { "Content-Type": contentType });
    } catch (err) {
        if (err.code) {
            throw new Error(err)
        }
        throw new AppError("Page not found!", {
            errorCode: ERROR_CODES.NOT_FOUND,
            api: false
        })
    }
}
// M2: Read todos (sections 4, 5.2, 5.3, 6.1 without parameters, 6.2)
export async function getHandler(req, res) {
    if (req.url.startsWith("/api/todos")) {
        const url = new URL(req.url, BASE_URL);
        const segments = url.pathname.split("/");
        // console.log(segments);

        if (
            segments.length > 4 ||
            (segments.length === 4 && parseNumber(segments[3]) === undefined)
        ) {
            return sendResponse(
                res,
                JSON.stringify({
                    error: {
                        code: "NOT_FOUND",
                        message: `No such todo found`,
                    },
                }),
                404,
                {
                    "Content-Type": getContentType(".json"),
                    "Cache-Control": "no-store",
                },
            );
        }

        try {
            const filePath = path.join("data", "todos.json");
            const todos = JSON.parse(await fs.readFile(filePath, "utf-8"));

            if (segments.length === 3) {
                return sendResponse(
                    res,
                    JSON.stringify({
                        todos,
                        count: todos.length,
                        total: todos.length,
                    }),
                    200,
                    {
                        "Content-Type": getContentType(".json"),
                        "Cache-Control": "no-store",
                    },
                );
            }

            const todoId = parseNumber(segments[3]);
            const todo = todos.find((currTodo) => currTodo.id === todoId);
            if (todo) {
                return sendResponse(res, JSON.stringify({ todo }), 200, {
                    "Content-Type": getContentType(".json"),
                    "Cache-Control": "no-store",
                });
            }
            return sendResponse(
                res,
                JSON.stringify({
                    error: {
                        code: "NOT_FOUND",
                        message: `No such todo found`,
                    },
                }),
                404,
                {
                    "Content-Type": getContentType(".json"),
                    "Cache-Control": "no-store",
                },
            );
        } catch (err) {
            console.log(err);
            return sendResponse(
                res,
                JSON.stringify({
                    error: {
                        code: "INTERNAL",
                        message:
                            "Sorry, there is a Glitch in the Matrix. Please try again after some time.",
                    },
                }),
                500,
                {
                    "Content-Type": getContentType(".json"),
                    "Cache-Control": "no-store",
                },
            );
        }
    }
    //   console.log(`GET: ${req.url}`)
}

export async function postHandler(req, res) {
    console.log(`POST: ${req.url}`);
}

export async function patchHandler(req, res) {
    console.log(`PATCH: ${req.url}`);
}

export async function deleteHandler(req, res) {
    console.log(`DELETE: ${req.url}`);
}

/**
    4: {
        "id": 7,
        "text": "buy oat milk",
        "status": "pending",
        "priority": "high",
        "tag": "home", (default null)
        "createdAt": "2026-12-02T09:30:00.000Z", 
        "updatedAt": "2026-12-02T09:30:00.000Z",
        "completedAt": null
        }
    5.2 Error
    5.3: Replies: api replies header {Cache-Control: no-store}
    6.1 w/o params: 
    6.2 get 1 todo
 */
