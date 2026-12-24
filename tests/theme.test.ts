import test from "node:test";
import assert from "node:assert/strict";
import { defaults } from "../src/data/defaults.ts";
import {
  eventHorizonTheme,
  migrateOriginalInventory,
  migrateOriginalTheme,
} from "../src/lib/theme.ts";

test("the updated inventory has the requested core languages and no invented proficiency ratings", () => {
  assert.deepEqual(
    defaults.technologies
      .filter(
        (technology) =>
          technology.group === "Programming languages" && technology.experience === "hands-on",
      )
      .map((technology) => technology.name),
    [
      "Python",
      "JavaScript",
      "TypeScript",
      "C++",
      "C#",
      "Java",
      "R",
      "Perl",
      "HTML5",
      "CSS3",
      "SQL",
    ],
  );
  assert.equal(
    new Set(defaults.technologies.map((technology) => technology.name)).size,
    defaults.technologies.length,
  );
  assert.equal(
    defaults.technologies.some((technology) => technology.level !== undefined),
    false,
  );
  for (const name of [
    "AWS",
    "Kubernetes",
    "Apache Kafka",
    "Elasticsearch",
    "PostgreSQL",
    "Tauri",
    "Rust",
    "Pop!_OS",
  ])
    assert.equal(
      defaults.technologies.find((technology) => technology.name === name)?.experience,
      "exploring",
    );
  assert.equal(
    defaults.technologies.some((technology) => technology.name === "Postman"),
    false,
  );
});
test("old saved palettes upgrade while custom colors and animation preferences survive", () => {
  const original = structuredClone(defaults);
  original.theme = { accent: "#dec18a", secondary: "#8baed1", intensity: 0.8, motion: false };
  const result = migrateOriginalTheme(original);
  assert.equal(result.theme.accent, eventHorizonTheme.accent);
  assert.equal(result.theme.secondary, eventHorizonTheme.secondary);
  assert.equal(result.theme.motion, false);
  const custom = structuredClone(defaults);
  custom.theme = { accent: "#d1227c", secondary: "#94dcab", intensity: 0.65, motion: false };
  assert.deepEqual(migrateOriginalTheme(custom).theme, custom.theme);
});
test("the old skills list upgrades without losing custom logos or separately added skills", () => {
  const legacy = structuredClone(defaults);
  legacy.technologies = [
    {
      id: "tech-0",
      name: "Python",
      group: "Programming Languages",
      icon: "python",
      logo: "https://example.com/my-python-logo.png",
      level: 80,
      color: "#dec18a",
      experience: "hands-on",
    },
    {
      id: "tech-5",
      name: "PHP",
      group: "Programming Languages",
      icon: "php",
      logo: "",
      level: 40,
      color: "#dec18a",
      experience: "hands-on",
    },
    {
      id: "custom-wasm",
      name: "WebAssembly",
      group: "My tools",
      icon: "code",
      logo: "",
      color: "#00ffcc",
      experience: "exploring",
    },
  ];
  const result = migrateOriginalInventory(legacy, defaults.technologies);
  assert.equal(
    result.technologies.find((technology) => technology.name === "Python")?.logo,
    "https://example.com/my-python-logo.png",
  );
  assert.equal(
    result.technologies.find((technology) => technology.name === "Python")?.level,
    undefined,
  );
  assert.equal(
    result.technologies.some((technology) => technology.name === "PHP"),
    false,
  );
  assert.equal(
    result.technologies.some((technology) => technology.id === "custom-wasm"),
    true,
  );
  assert.equal(result.technologies.length, defaults.technologies.length + 1);
  assert.deepEqual(migrateOriginalInventory(result, defaults.technologies), result);
});

test("saved violet theme and default skill tints migrate without changing custom values", () => {
  const legacy = structuredClone(defaults);
  legacy.theme = { accent: "#b69cff", secondary: "#64e5ed", motion: false, intensity: 0.52 };
  legacy.technologies[0].color = "#b69cff";
  legacy.technologies[1].color = "#ff1701";
  const result = migrateOriginalTheme(legacy);
  assert.deepEqual(result.theme, { ...eventHorizonTheme, motion: false, intensity: 0.52 });
  assert.equal(result.technologies[0].color, defaults.technologies[0].color);
  assert.equal(result.technologies[1].color, "#ff1701");
  assert.deepEqual(migrateOriginalTheme(result), result);
});
