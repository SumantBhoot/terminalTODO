import test, { describe } from "node:test";
import assert from "node:assert/strict";
import { parseInteger } from "./parseInteger.js";

const tests = [
    {
        input: 2.3,
        expected: "error",
        expectedError: true,
        description: "throws on decimals with non-zero decimal part",
    },
    {
        input: 2.0,
        expected: 2,
        description: "should parse decimal numbers with zero decimal part",
    },
    {
        input: -1,
        expected: "error",
        expectedError: true,
        description: "throws on negative integers",
    },
    {
        input: NaN,
        expected: "error",
        expectedError: true,
        description: "throws on NaN",
    },
    {
        input: null,
        expected: "error",
        expectedError: true,
        description: "throws on null input",
    },
    {
        input: undefined,
        expected: "error",
        expectedError: true,
        description: "throws on undefined input",
    },
    {
        input: [1, 2],
        expected: "error",
        expectedError: true,
        description: "throws on array inputs",
    },
    {
        input: {},
        expected: "error",
        expectedError: true,
        description: "throws on object inputs",
    },
    {
        input: Number.MAX_SAFE_INTEGER + "1",
        expected: "error",
        expectedError: true,
        description: "throws on too large string inputs",
    },
    {
        input: "",
        expected: "error",
        expectedError: true,
        description: "throws on 0 length string input",
    },
    {
        input: "001",
        expected: "error",
        expectedError: true,
        description: "throws on leading 0s inputs",
    },
    {
        input: "1.0",
        expected: "error",
        expectedError: true,
        description: "throws on non-digit char containing string inputs",
    },
    {
        input: Number.MAX_SAFE_INTEGER + "",
        expected: "error",
        expectedError: true,
        description: "throws on too big numbers",
    },
];

describe("parseInteger", () => {
    tests.forEach(({ input, expected, expectedError, description }, index) => {
        const testName = `test: ${index + 1} - ${description}`;
        if (expectedError) {
            return test(testName, () => {
                assert.throws(() => parseInteger(input));
            });
        }
        test(testName, () => {
            const result = parseInteger(input);
            assert.equal(result, expected);
        });
    });
});
