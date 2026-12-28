import path from 'node:path'
export const PORT = process.env.PORT || 8000;
export const HOST = process.env.HOST || "127.0.0.1";
export const BASE_URL = `http://${HOST}:${PORT}`;
export const TODO_FILE_PATH = path.join('data', 'todos.json')
export const TODO_TEMP_PATH = path.join('data', 'todos.json.tmp')