let lastFinished = Promise.resolve()

export async function addToWriteQueue(helper, params={}) {
    const result = lastFinished.then(() => helper(params));
    lastFinished = result.catch(() => {})
    return result;
}