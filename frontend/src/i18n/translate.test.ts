import assert from "node:assert/strict";
import test from "node:test";
import { en } from "./en.ts";
import { am } from "./am.ts";
import { isLanguageCode, translate } from "./translate.ts";

test("English returns the dictionary text", () => {
  assert.equal(translate("en", "nav.myProgress"), "My Progress");
});

test("Amharic returns the Amharic text where translated", () => {
  assert.equal(translate("am", "nav.myProgress"), am["nav.myProgress"]);
  assert.notEqual(translate("am", "nav.myProgress"), en["nav.myProgress"]);
});

test("languages without a dictionary fall back to English", () => {
  for (const code of ["om", "ti", "ar"] as const) {
    assert.equal(translate(code, "nav.myProgress"), en["nav.myProgress"]);
  }
});

test("a key missing from Amharic falls back to English, never a raw key", () => {
  const missing = (Object.keys(en) as (keyof typeof en)[]).filter(
    (key) => !(key in am),
  );
  // If every key is translated this test has nothing to check; the
  // fallback path is still covered by the no-dictionary test above.
  for (const key of missing) {
    assert.equal(translate("am", key), en[key]);
    assert.notEqual(translate("am", key), key);
  }
});

test("placeholders are interpolated in both languages", () => {
  assert.equal(
    translate("en", "progress.lessonsOf", { done: 3, total: 10 }),
    "3 of 10 lessons",
  );
  const amharic = translate("am", "progress.lessonsOf", {
    done: 3,
    total: 10,
  });
  assert.ok(amharic.includes("3") && amharic.includes("10"));
  assert.ok(!amharic.includes("{done}") && !amharic.includes("{total}"));
  // Unknown placeholders are left untouched rather than blanked.
  assert.equal(
    translate("en", "progress.lessonsOf", { done: 3 }),
    "3 of {total} lessons",
  );
});

test("isLanguageCode accepts only switcher codes", () => {
  assert.equal(isLanguageCode("am"), true);
  assert.equal(isLanguageCode("en"), true);
  assert.equal(isLanguageCode("fr"), false);
  assert.equal(isLanguageCode(null), false);
});

// Dictionary integrity (hardening): every placeholder in an English
// string must appear identically in its Amharic translation, or the
// interpolated value would silently vanish for Amharic users.
test("every Amharic value keeps the English placeholders", () => {
  const placeholders = (text: string) => {
    const found: string[] = [];
    const pattern = /\{(\w+)\}/g;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) {
      found.push(match[1]);
    }
    return found.sort();
  };
  for (const key of Object.keys(en) as (keyof typeof en)[]) {
    const translated = am[key];
    if (translated === undefined) continue;
    assert.deepEqual(
      placeholders(translated),
      placeholders(en[key]),
      `placeholder mismatch for ${key}`,
    );
  }
});

// Empty Amharic values are only allowed where Amharic sentence
// structure makes the fragment unnecessary (the agreement sentence is
// verb-final: "የአገልግሎት ውሎችንና የግላዊነት ፖሊሲን እስማማለሁ"). Any other
// empty value is an untranslated string hiding as a blank.
test("no empty Amharic values outside the agreement sentence", () => {
  const allowedEmpty = new Set(["auth.agreeLead", "auth.agreeAnd"]);
  for (const [key, value] of Object.entries(am)) {
    if (value !== undefined && value.trim() === "") {
      assert.ok(allowedEmpty.has(key), `unexpected empty Amharic value: ${key}`);
    }
  }
});

// Amharic coverage is complete today (481/481 keys). This pins that
// standard: a new English key without an Amharic translation fails
// here instead of silently showing English on a translated surface.
test("Amharic covers every English key", () => {
  const missing = (Object.keys(en) as (keyof typeof en)[]).filter(
    (key) => !(key in am),
  );
  assert.deepEqual(missing, []);
});
