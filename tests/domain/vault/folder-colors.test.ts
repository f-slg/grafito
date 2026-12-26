import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FOLDER_COLORS,
  folderColors,
  paintFolders,
} from "../../../src/domain/vault/folder-colors.ts";

test("one or many folders by ID, keeping the others when a color is reset", () => {
  const [original, blue, green] = FOLDER_COLORS;
  const both = paintFolders(null, ["a", "b"], blue);
  const changed = paintFolders(both, ["a"], green);
  assert.equal(folderColors(changed).get("a"), green);
  assert.equal(folderColors(changed).get("b"), blue);
  const reset = paintFolders(changed, ["a"], original);
  assert.equal(folderColors(reset).has("a"), false);
  assert.equal(folderColors(reset).get("b"), blue);
  assert.equal(paintFolders(reset, ["b"], original), null);
});

test("bad preferences and unknown colors stay out of the UI", () => {
  for (const raw of [null, "{}", "[", "true", '["Azul"]', '{"a":"text-red-600"}'])
    assert.equal(folderColors(raw).size, 0);
  const stored = paintFolders(null, ["__proto__", "constructor"], FOLDER_COLORS[1]);
  assert.equal(folderColors(stored).size, 2);
});
