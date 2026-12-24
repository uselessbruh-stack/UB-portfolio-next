import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Portfolio from "../src/components/Portfolio.tsx";
import { defaults } from "../src/data/defaults.ts";
import type { SectionId } from "../src/lib/schema.ts";

function render(first: SectionId, motion = true) {
  const content = structuredClone(defaults);
  content.theme.motion = motion;
  content.sections.sort((a, b) => Number(b.id === first) - Number(a.id === first));
  content.projects = [
    {
      ...content.projects[0],
      id: "fixture",
      title: "Example code",
      languages: ["Rust", "Python"],
      sourceUrl: "https://github.com/uselessbruh-stack/example",
    },
    {
      ...content.projects[0],
      id: "hidden",
      title: "Private preference",
      languages: ["Python"],
      hidden: true,
    },
  ];
  return renderToStaticMarkup(
    createElement(Portfolio, { content, sync: { available: true, syncedAt: null } }),
  );
}
test("About renders the interactive language grid and matches secondary languages", () => {
  const html = render("about");
  assert.match(html, /1 public project/);
  assert.match(html, /Example code/);
  assert.doesNotMatch(html, /Private preference/);
  assert.match(html, /Change planet/);
  assert.match(html, /Explore sky/);
  assert.equal(
    html
      .split('class="language-grid"')[1]
      .split("</div>")[0]
      .match(/aria-pressed=/g)?.length,
    11,
  );
});
test("Contact reuses the original Google Maps embed", () => {
  const html = render("contact");
  assert.ok(html.includes("https://www.google.com/maps/embed?pb="));
  assert.ok(html.includes("Ramamurthy%20Nagar%2C%20Bengaluru"));
  assert.match(html, /Send message/);
});
test("projects, academics and skills can render independently", () => {
  assert.match(render("academics"), /Education/);
  assert.match(render("projects"), /Search projects/);
  assert.match(render("skills"), /Search skills and tools/);
});

test("the introduction greets visitors before the portal and respects motion settings", () => {
  const html = render("about");
  assert.match(html, /krish.svg/);
  assert.match(html, /data-intro="waiting"/);
  assert.match(html, /<img[^>]+src="\/assets\/horizon\.webp"/);
  assert.match(html, /Replay Krish/);
  assert.match(html, /Welcome to my world!/);
  assert.match(html, /Skip intro/);
  assert.ok(html.indexOf("krish.svg") < html.indexOf('class="horizon"'));
  assert.doesNotMatch(render("about", false), /krish.svg|Skip intro/);
});
