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

// function testing() {
//     console.log("\nTesting:\n");
//     const tests = [
//         "buy \n milk",
//         "<b>buy</b> milk",
//         "hi<script>alert(1)</script>",
//         "<img src=x onerror=alert(1)> ",
//         "Tom & Jerry",
//         "buy if price < 5",
//         "naïve ☕ 日本語",
//     ];

//     const expectedResults = [
//         "buy milk",
//         "buy milk",
//         "hi",
//         "",
//         "Tom & Jerry",
//         "buy if price < 5",
//         "naïve ☕ 日本語",
//     ];

//     tests.forEach((test, index) => {
//         const cleaned = cleanText(test);
//         console.log(
//             `Input: ${test}\nCleaned: ${cleaned}\nExpected: ${expectedResults[index]}\n`,
//         );
//     });
// }

// testing();
