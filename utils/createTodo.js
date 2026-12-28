import fs from "node:fs/promises";
import { TODO_FILE_PATH } from "../config.js";
import { getTodos } from "./getTodos.js";

/**
 * 
    {
        "id": 7,
        "text": "buy oat milk",
        "status": "pending",
        "priority": "high",
        "tag": "home",
        "createdAt": "2026-12-02T09:30:00.000Z",
        "updatedAt": "2026-12-02T09:30:00.000Z",
        "completedAt": null
    }
 */

let lastFinished = Promise.resolve();

export async function createTodo(todo) {
    const result = lastFinished.then(() => addTodo(todo));
    lastFinished = result.catch(() => {});
    return result;
}

async function addTodo({
    text,
    status = "pending",
    priority = "medium",
    tag = null,
} = {}) {
    // getTodos takes care if todos.json not present
    const { todos, freeId } = await getTodos();
    const timestamp = new Date().toISOString();
    const newTodo = {
        id: freeId,
        text,
        status,
        priority,
        tag,
        createdAt: timestamp,
        updatedAt: timestamp,
        completedAt: status === "done" ? timestamp : null,
    };

    await fs.writeFile(
        TODO_FILE_PATH,
        JSON.stringify({
            todos: [...todos, newTodo],
            freeId: freeId + 1,
        }),
    );
    return newTodo;
}
