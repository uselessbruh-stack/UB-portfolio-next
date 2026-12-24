import test from "node:test";
import assert from "node:assert/strict";
import { contentSchema } from "../src/lib/schema.ts";
import { defaults } from "../src/data/defaults.ts";

test("the imported portfolio content passes validation", () => {
  assert.equal(contentSchema.safeParse(defaults).success, true);
});
test("unsafe URLs, invalid theme colors, and oversized content are rejected", () => {
  const unsafe = structuredClone(defaults);
  unsafe.projects[0].url = "javascript:alert(1)";
  assert.equal(contentSchema.safeParse(unsafe).success, false);
  const colors = structuredClone(defaults);
  colors.theme.accent = "red; background:url(x)";
  assert.equal(contentSchema.safeParse(colors).success, false);
  const oversized = structuredClone(defaults);
  oversized.profile.bio = "x".repeat(6001);
  assert.equal(contentSchema.safeParse(oversized).success, false);
});
test("navigation must have unique sections and at least one visible section", () => {
  const duplicate = structuredClone(defaults);
  duplicate.sections[1].id = duplicate.sections[0].id;
  assert.equal(contentSchema.safeParse(duplicate).success, false);
  const hidden = structuredClone(defaults);
  hidden.sections.forEach((section) => {
    section.enabled = false;
  });
  assert.equal(contentSchema.safeParse(hidden).success, false);
});
test("duplicate project identities and foreign repository overrides are rejected", () => {
  const duplicate = structuredClone(defaults);
  duplicate.projects.push(duplicate.projects[0]);
  assert.equal(contentSchema.safeParse(duplicate).success, false);
  const foreign = structuredClone(defaults);
  foreign.projects[0].repo = "another-account/repository";
  assert.equal(contentSchema.safeParse(foreign).success, false);
});
