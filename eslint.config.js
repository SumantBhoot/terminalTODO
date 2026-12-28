import js from "@eslint/js";
import globals from "globals";
import { defineConfig } from "eslint/config";

export default defineConfig([
    // every JS file: use the recommended rules
    { files: ["**/*.js"], plugins: { js }, extends: ["js/recommended"] },
    // backend: process, Buffer... exist
    {
        files: ["**/*.js"],
        ignores: ["public/**"],
        languageOptions: { globals: globals.node },
        rules: {
            complexity: ["warn", 10],
        },
    },
    // frontend: document, window... exist
    {
        files: ["public/**/*.js"],
        languageOptions: { globals: globals.browser },
    },
    {
        rules: {
            "prefer-const": "error", // use const if it's never reassigned
            eqeqeq: "error", // === instead of ==
            "no-var": "error",
        },
    },
    {
        files: ["**/*.js"],
        ignores: ["public/**", "utils/writeTodoFile.js"],
        rules: {
            "no-restricted-syntax": [
                "error",
                {
                    selector:
                        "CallExpression[callee.object.name='fs'][callee.property.name=/^(?:writeFile|rename)$/]",
                    message: "Use writeTodoFile() so writes stay atomic",
                },
            ],
        },
    },
    {
        files: ["**/utils/*.js"],
        rules: {
            "no-restricted-imports": ["error", {
                patterns: [{
                    group: ["**/routeHandlers/*"],
                    message: "utils must not depend on route handlers",
                }]
            }]
        }
    }
]);
