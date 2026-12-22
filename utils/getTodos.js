import path from "node:path";
import fs from "node:fs/promises";
import { parseInteger } from "./parseInteger.js";
import {
    AppError,
    ERROR_CODES,
    isNotFoundErrorCode,
} from "../errorHandler/errorHandler.js";

export async function getTodos(filters = {}) {
    try {
        const filePath = path.join("data", "todos.json");
        const todos = JSON.parse(await fs.readFile(filePath, "utf-8"));
        return { todos, total: todos.length };
    } catch (err) {
        if (isNotFoundErrorCode(err.code)) {
            // call createTodos()
            return;
        }
        throw err;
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
    const { todos } = await getTodos();
    const todo = todos.find((currTodo) => currTodo.id === id);
    if (!todo) {
        throw new AppError("todo not found", {
            errorCode: ERROR_CODES.NOT_FOUND,
        });
    }
    return todo;
}
