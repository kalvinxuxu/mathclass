import assert from "node:assert/strict";
import test from "node:test";

import {
  getLandingPageContent,
  getLandingPrimaryCtaHref,
  getLandingSecondaryCtaHref,
  getLandingViewFromSearch,
} from "../src/utils/landingPage.js";

test("landing page content uses the approved four-section order", () => {
  const content = getLandingPageContent();

  assert.deepEqual(
    content.sections.map((section) => section.id),
    ["hero", "prototype-proof", "current-progress", "expansion-path"],
  );
});

test("landing page hero uses the approved investor-facing copy", () => {
  const content = getLandingPageContent();

  assert.equal(content.hero.title, "一个正在持续打磨的 AI 数学课堂产品原型");
  assert.equal(
    content.hero.subtitle,
    "支持讲解、互动练习与学习进度跟踪的数学课堂原型",
  );
});

test("landing page CTAs route to classroom demo and progress section", () => {
  assert.equal(getLandingPrimaryCtaHref(), "?view=classroom");
  assert.equal(getLandingSecondaryCtaHref(), "#current-progress");
});

test("landing view defaults to project and only switches on explicit classroom query", () => {
  assert.equal(getLandingViewFromSearch(""), "project");
  assert.equal(getLandingViewFromSearch("?view=classroom"), "classroom");
  assert.equal(getLandingViewFromSearch("?view=unknown"), "project");
});