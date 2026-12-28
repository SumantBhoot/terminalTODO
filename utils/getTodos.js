import fs from "node:fs/promises";
import { parseInteger } from "./parseInteger.js";
import {
    AppError,
    ERROR_CODES,
    isNotFoundErrorCode,
} from "../errorHandler/errorHandler.js";
import { createTodoFile } from "./createTodoFile.js";
import { TODO_FILE_PATH } from "../config.js";

export async function getTodos(filters = {}) {
    const INVALID_DATA = "INVALID_DATA";
    try {
        const data = JSON.parse(await fs.readFile(TODO_FILE_PATH, "utf-8"));
        if (!data || !Array.isArray(data["todos"]) || !Number.isSafeInteger(data["freeId"]) || data["freeId"] < 1 ) {
            throw new Error(INVALID_DATA);
        }
        const { todos, freeId } = data;
        return { todos, total: todos.length, freeId };
    } catch (err) {
        if (isNotFoundErrorCode(err.code)) {
            await createTodoFile();
            return await getTodos();
        }
        // Just for server console
        let msg = `Can't start ${TODO_FILE_PATH}`
        if (err.code) {
            msg = `Error while reading the file ${TODO_FILE_PATH}`
        } 
        else if (err.message === INVALID_DATA) {
            msg = `There is invalid data in ${TODO_FILE_PATH}`
        }
        else if (err instanceof SyntaxError) {
            msg = `Syntax error in ${TODO_FILE_PATH}`
        }
        throw new Error(`${msg}: ${err.message}`, { cause: err });
    }
}

export async function getTodo(id) {
    try {
        id = parseInteger(id);
    } catch (err) {
        throw new AppError("todo id invalid", {
            errorCode: ERROR_CODES.NOT_FOUND,
        });
    }
    const { todos, freeId } = await getTodos();
    const todo = todos.find((currTodo) => currTodo.id === id);
    if (!todo) {
        throw new AppError("todo not found", {
            errorCode: ERROR_CODES.NOT_FOUND,
        });
    }
    return { todo, todos, freeId };
}
