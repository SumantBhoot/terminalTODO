let lastFinished = Promise.resolve()

export function getLastFinished() {
    return lastFinished
}

export function addToQueue(promise) {
    lastFinished = promise.catch(() => {})
}