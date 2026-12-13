import path from "node:path"
import fs from "node:fs/promises"
import { parseNumber } from "./parseNumber.js";

export async function getTodos() {
    const filePath = path.join("data", "todos.json");
    const todos = JSON.parse(await fs.readFile(filePath, "utf-8"));
    return todos
}

export async function getTodo(id) {
    if (typeof id === 'string') {
        id = parseNumber(id)
    }
    if (!id || typeof id !== 'number' || id < 0) {
        return undefined
    }
    const todos = await getTodos()
    const todo = todos.find(currTodo => currTodo.id === id)
    return todo
}