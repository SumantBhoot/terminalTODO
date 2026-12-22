import path from "node:path";
import fs from "node:fs/promises";
import { getContentType } from "../utils/getContentType.js";
import { BASE_URL } from "../config.js";
import { sendResponse } from "../utils/sendResponse.js";
import { parseInteger } from "../utils/parseInteger.js";
import { decodeURL } from "../utils/decodeURL.js";
import { AppError, ERROR_CODES, isNotFoundErrorCode } from "../errorHandler/errorHandler.js";
import { sendApiResponse } from "../utils/sendApiResponse.js";
import { getTodo, getTodos } from "../utils/getTodos.js";

export async function serveStatic(req, res) {
    const url = decodeURL(req);
    const decodedPathname = url.pathname;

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
        if (isNotFoundErrorCode(err.code)) {
            throw new AppError("Page not found!", {
                errorCode: ERROR_CODES.NOT_FOUND,
                api: false,
            });
        }
        throw err;
    }
}
// M2: Read todos (sections 4, 5.2, 5.3, 6.1 without parameters, 6.2)
export async function getHandler(req, res) {
    const { pathname, searchParams, main, id } = req.decodedUrl;
    if (main === 'todos') {
        if (id !== undefined) {
            const todo = await getTodo(id)
            return sendApiResponse(res, { todo })
        }

        const { todos, total } = await getTodos()
        return sendApiResponse(res, {
            todos,
            count: todos.length,
            total
        });
        
        // try {
        //     const filePath = path.join("data", "todos.json");
        //     const todos = JSON.parse(await fs.readFile(filePath, "utf-8"));

        //     if (segments.length === 3) {
        //         return sendResponse(
        //             res,
        //             JSON.stringify({
        //                 todos,
        //                 count: todos.length,
        //                 total: todos.length,
        //             }),
        //             200,
        //             {
        //                 "Content-Type": getContentType(".json"),
        //                 "Cache-Control": "no-store",
        //             },
        //         );
        //     }

        //     const todoId = parseInteger(segments[3]);
        //     const todo = todos.find((currTodo) => currTodo.id === todoId);
        //     if (todo) {
        //         return sendResponse(res, JSON.stringify({ todo }), 200, {
        //             "Content-Type": getContentType(".json"),
        //             "Cache-Control": "no-store",
        //         });
        //     }
        //     return sendResponse(
        //         res,
        //         JSON.stringify({
        //             error: {
        //                 code: "NOT_FOUND",
        //                 message: `No such todo found`,
        //             },
        //         }),
        //         404,
        //         {
        //             "Content-Type": getContentType(".json"),
        //             "Cache-Control": "no-store",
        //         },
        //     );
        // } catch (err) {
        //     console.log(err);
        //     return sendResponse(
        //         res,
        //         JSON.stringify({
        //             error: {
        //                 code: "INTERNAL",
        //                 message:
        //                     "Sorry, there is a Glitch in the Matrix. Please try again after some time.",
        //             },
        //         }),
        //         500,
        //         {
        //             "Content-Type": getContentType(".json"),
        //             "Cache-Control": "no-store",
        //         },
        //     );
        // }
    }
    else if (main === 'stats') {

    }
    else if (main === 'events') {

    }
    else {
        console.error(`getHandler getting invalid main: ${main}`)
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
