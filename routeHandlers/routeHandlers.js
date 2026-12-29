import path from "node:path";
import fs from "node:fs/promises";
import { getContentType } from "../utils/getContentType.js";
import { sendResponse } from "../utils/sendResponse.js";
import { decodeURL } from "../utils/decodeURL.js";
import {
    AppError,
    ERROR_CODES,
    isNotFoundErrorCode,
} from "../errorHandler/errorHandler.js";
import { sendApiResponse } from "../utils/sendApiResponse.js";
import { getTodo, getTodos } from "../utils/getTodos.js";
import { getJsonBody } from "../utils/getJsonBody.js";
import { validateFields } from "../utils/validateFields.js";
import { createTodo } from "../utils/createTodo.js";
import { updateTodo } from "../utils/updateTodo.js";
import { deleteTodo, deleteDoneTodos } from "../utils/deleteTodo.js";
import { addToWriteQueue } from "../queue/writeQueue.js";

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

export async function getHandler(req, res) {
    const { searchParams, main, id } = req.decodedUrl;
    if (main === "todos") {
        if (id !== undefined) {
            const { todo } = await getTodo(id);
            return sendApiResponse(res, { todo });
        }

        const { todos, total } = await getTodos(searchParams);
        return sendApiResponse(res, {
            todos,
            count: todos.length,
            total,
        });
    } else if (main === "stats") {
        // console.log(`GET: ${req.url}`)
    } else if (main === "events") {
        // console.log(`GET: ${req.url}`)
    } else {
        const msg = `getHandler getting invalid main: ${main}`;
        console.error(msg);
        throw new Error(msg)
    }
    return;
}

export async function postHandler(req, res) {

    const body = await getJsonBody(req);
    req.body = validateFields(body, { text: true });
    const todo = await addToWriteQueue(createTodo, req.body);

    sendApiResponse(res, { todo }, 201, {
        Location: `/api/todos/${todo.id}`,
    });
}

export async function patchHandler(req, res) {
    const { id } = req.decodedUrl;

    const body = await getJsonBody(req);
    req.body = validateFields(body);
    const todo = await addToWriteQueue(updateTodo, { id, body:req.body })

    sendApiResponse(res, { todo }, 200)
}

export async function deleteHandler(req, res) {
    const { searchParams, id } = req.decodedUrl;

    if (id !== undefined) {
        await addToWriteQueue(deleteTodo, { id })
        return sendApiResponse(res,'',204)
    }
    
    const { status } = searchParams;
    if (status !== "done") {
        throw new AppError("Can only delete status=done todos", {
            errorCode: ERROR_CODES.VALIDATION
        })
    }
    // Only delete done todos
    const deletedIds = await addToWriteQueue(deleteDoneTodos)
    return sendApiResponse(res, { 'deleted': deletedIds }, 200)
}
