import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";
import {join} from "node:path";
import ts from "typescript";

const {useCases} = JSON.parse(readFileSync("capability.json", "utf8"));
const titles = [];

function collect(node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "test") {
        const title = node.arguments[0];
        assert.ok(title && ts.isStringLiteral(title), "Test titles must be explicit string literals");
        titles.push(title.text);
    }
    ts.forEachChild(node, collect);
}

for (const name of readdirSync("tests").filter(name => name.endsWith(".spec.ts"))) {
    const path = join("tests", name);
    collect(ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true));
}

assert.equal(new Set(useCases).size, useCases.length, "Duplicate capability");
assert.equal(new Set(titles).size, titles.length, "Duplicate test title");
assert.deepEqual([...titles].sort(), [...useCases].sort(), "Capabilities and tests must match exactly");
console.log(`${titles.length} capability titles matched exactly.`);
