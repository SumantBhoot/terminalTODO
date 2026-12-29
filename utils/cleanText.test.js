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

import test from "node:test"
import assert from "node:assert/strict"
import { cleanText } from "./cleanText.js"

