export function sendResponse(res, content, statusCode = 200, headers = {}) {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'GET', 'POST', 'PATCH', 'DELETE')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.writeHead(statusCode, headers)
    res.end(content)
}