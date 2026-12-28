import fs from "node:fs/promises";
import { writeTodoFile } from "./writeTodoFile.js";
export async function createTodoFile() {
    await fs.mkdir("data", { recursive: true });
    return await writeTodoFile({ todos: [], freeId: 1 })
}
