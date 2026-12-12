import { sendResponse } from "./utils/sendResponse";

export function sendApiResponse(res, content, statusCode = 200, headers = {}) {
    res.setHeader('Content-Type', "application/json; charset=utf-8")
    res.setHeader('Cache-Control', 'no-store')
    if (typeof content === 'object') {
        content = JSON.stringify(content)
    }
    sendResponse(
        res,
        content,
        statusCode,
        headers
    )
}