import { BASE_URL } from "../config.js";

export function decodeURL(url) {
    const urlObj = new URL(url, BASE_URL);
    if (urlObj.pathname.indexOf("%00") >= 0) {
        throw new Error("URL can't contain a null byte (%00)");
    }
    const decodedPathname = decodeURIComponent(urlObj.pathname);
    return { pathname: decodedPathname }
}
