import test, { describe } from "node:test";
import assert from "node:assert/strict";
import { cleanText } from "./cleanText.js";

const tests = [
    {
        input: "buy \n milk",
        expected: "buy milk",
        description: "Remove newlines",
    },
    {
        input: "<b>buy</b> milk",
        expected: "buy milk",
        description: "Remove HTML tags",
    },
    {
        input: "hi<script>alert(1)</script>",
        expected: "hi",
        description: "Remove script tags",
    },
    {
        input: "<img src=x onerror=alert(1)> ",
        expected: "",
        description: "Remove img tags",
    },
    {
        input: "Tom & Jerry",
        expected: "Tom & Jerry",
        description: "Preserve special characters",
    },
    {
        input: "buy if price < 5",
        expected: "buy if price < 5",
        description: "Preserve comparison operators",
    },
    {
        input: "naïve ☕ 日本語",
        expected: "naïve ☕ 日本語",
        description: "Preserve Unicode characters",
    },
];

describe("cleanText", () => {
    tests.forEach((text, index) => {
        test(`test: ${index} - ${text.description}`, () => {
            const cleaned = cleanText(text.input);
            assert.equal(cleaned, text.expected);
        });
    });
});
