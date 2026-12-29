import { getTodo, getTodos } from "./getTodos.js";
import { writeTodoFile } from "./writeTodoFile.js";

export async function deleteTodo({ id:todoId }) {
    const { todo, todos:oldTodos, freeId } = await getTodo(todoId)
    const newTodos = oldTodos.filter(cTodo => cTodo.id !== todoId)
    await writeTodoFile({ todos: newTodos, freeId })
    return todo
}

export async function deleteDoneTodos() {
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