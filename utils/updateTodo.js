import { addToQueue, getLastFinished } from "../queue/writeQueue.js";
import { getTodo } from "./getTodos.js";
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

export async function updateTodo(todoId, body) {
    const result = getLastFinished().then(() => editTodo(todoId, body))
    addToQueue(result)
    return result;
}

async function editTodo(todoId, body) {
    const { todo: updatedTodo, todos: oldTodos, freeId } = await getTodo(todoId);
    for (const [field, val] of Object.entries(body)) {
        updatedTodo[field] = val;
    }
    const timestamp = new Date().toISOString();
    updatedTodo["updatedAt"] = timestamp;
    if (
        updatedTodo["completedAt"] === null &&
        updatedTodo["status"] === "done"
    ) {
        updatedTodo["completedAt"] = timestamp;
    }
    else if (updatedTodo['status'] !== 'done') {
        updatedTodo['completedAt'] = null;
    }
    const updatedTodos = oldTodos.map((todo) => {
        if (todo.id === todoId) {
            return updatedTodo;
        }
        return todo;
    });
    await writeTodoFile({
        todos: updatedTodos,
        freeId,
    });
    return updatedTodo;
}
