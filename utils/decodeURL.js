import { BASE_URL } from "../config.js";
import { AppError, ERROR_CODES } from "../errorHandler/errorHandler.js";

export function decodeURL({ url, api }) {
    try {
        const urlObj = new URL(url, BASE_URL);
        if (urlObj.pathname.indexOf("%00") >= 0) {
            throw new Error("URL can't contain a null byte (%00)");
        }
        // TODO: handle repeated params overriding
        const searchParams = Object.fromEntries(urlObj.searchParams);
        const pathname = decodeURIComponent(urlObj.pathname);
        return { pathname, searchParams };
    } catch (err) {
        if (api) {
            throw new AppError(err.message, {
                errorCode: ERROR_CODES.NOT_FOUND,
                api: true
            })
        }
        throw new AppError(err.message, {
            errorCode: ERROR_CODES.VALIDATION,
            api: false,
        });
    }
}
