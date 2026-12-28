import fs from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { TODO_FILE_PATH, TODO_TEMP_PATH } from "../config.js";

export async function writeTodoFile(content) {
    await fs.writeFile(TODO_TEMP_PATH, JSON.stringify(content));
    await renameWithRetries()
}

async function renameWithRetries() {
    const MAX_ATTEMPTS = 5;
    const RETRIABLE_CODES = ["EPERM", "EBUSY", "EACCES"];
    let attempts = 0;
    while (attempts < MAX_ATTEMPTS) {
        try {
            await fs.rename(TODO_TEMP_PATH, TODO_FILE_PATH);
            break;
        } catch (err) {
            attempts++;
            if (
                !RETRIABLE_CODES.includes(err.code) ||
                attempts === MAX_ATTEMPTS
            ) {
                throw err;
            }
            await sleep(20)
        }
    }
}
