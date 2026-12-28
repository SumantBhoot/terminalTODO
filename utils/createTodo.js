import { getTodos } from "./getTodos.js";
import { addToQueue, getLastFinished } from "../queue/writeQueue.js";
import { writeTodoFile } from "./writeTodoFile.js";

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

export async function createTodo(todo) {
    const result = getLastFinished().then(() => addTodo(todo));
    addToQueue(result);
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
    await writeTodoFile({
        todos: [...todos, newTodo],
        freeId: freeId + 1,
    });
    return newTodo;
}
