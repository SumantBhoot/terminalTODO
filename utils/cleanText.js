import sanitizeHtml from "sanitize-html";
/**
    Apply in this order:
    1. Remove HTML tags. Remove <script> and <style> together with what is inside them.
    2. Turn every run of whitespace, line breaks included, into one space.
    3. Trim both ends.
 */
export function cleanText(text) {
    let cleanerText = sanitizeHtml(text, {
        allowedTags: [],
        allowedAttributes: {},
        nonTextTags: ["style", "script"],
        escapeHtml(s) {
            return s;
        },
    });
    cleanerText = cleanerText.replace(/\s+/g, " ").trim();
    return cleanerText;
}