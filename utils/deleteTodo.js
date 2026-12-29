import { addToQueue, getLastFinished } from "../queue/writeQueue.js";
import { getTodo, getTodos } from "./getTodos.js";
import { writeTodoFile } from "./writeTodoFile.js";

export async function deleteTodo(todoId) {
    const result = getLastFinished().then(() => removeTodo(todoId))
    addToQueue(result)
    return result
}

async function removeTodo(todoId) {
    const { todo, todos:oldTodos, freeId } = await getTodo(todoId)
    const newTodos = oldTodos.filter(cTodo => cTodo.id !== todoId)
    await writeTodoFile({ todos: newTodos, freeId })
    return todo
}

export async function deleteDoneTodos() {
    const result = getLastFinished().then(() => removeDoneTodos())
    addToQueue(result)
    return result
}

async function removeDoneTodos() {
    const { todos:oldTodos, freeId } = await getTodos()
    const deletedIds = []
    const newTodos = oldTodos.filter(({ id, status }) => {
        if (status !== 'done') {
            return true;
        }
        deletedIds.push(id)
        return false;
    })
    await writeTodoFile({ todos: newTodos, freeId })
    return deletedIds
}