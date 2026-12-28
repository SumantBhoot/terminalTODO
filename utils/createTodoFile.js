import fs from "node:fs/promises";
import { TODO_FILE_PATH, TODO_TEMP_PATH } from "../config.js";
export async function createTodoFile() {
    await fs.mkdir("data", { recursive: true });
    await fs.writeFile(TODO_TEMP_PATH, JSON.stringify({ todos: [], freeId: 1 }));
    return await fs.rename(TODO_TEMP_PATH, TODO_FILE_PATH)
}
