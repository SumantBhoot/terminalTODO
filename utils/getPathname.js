import { BASE_URL } from "../config.js";
import { AppError, ERROR_CODES } from "../errorHandler/errorHandler.js";

export function getPathname(reqUrl) {
    try {
        const url = new URL(reqUrl, BASE_URL)
        return url.pathname
    }
    catch (err) {
        console.error(`Invalid req.url: ${reqUrl}`)
        throw new AppError('Invalid URL', {
            errorCode: ERROR_CODES.VALIDATION,
            api: false
        })
    }
}