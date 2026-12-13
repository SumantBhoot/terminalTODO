import { BASE_URL } from "../config.js";

export function decodeURL(url) {
    const urlObj = new URL(url, BASE_URL);
    if (urlObj.pathname.indexOf("%00") >= 0) {
        throw new Error("URL can't contain a null byte (%00)");
    }
    // TODO: handle repeated params overriding
    const searchParams = Object.fromEntries(urlObj.searchParams)
    const pathname = decodeURIComponent(urlObj.pathname);
    return { pathname, searchParams }
}
