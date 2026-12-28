import fs from "node:fs/promises";
import { TODO_FILE_PATH } from "../config.js";
export async function createTodoFile() {
    await fs.mkdir("data", { recursive: true });
    return await fs.writeFile(TODO_FILE_PATH, JSON.stringify({ todos: [], freeId: 1 }));
}
