import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeHtml, isCleanHtml } from "./sanitizeHtml.ts";

test("plain text passes through escaped", () => {
  assert.equal(sanitizeHtml("Hello & welcome <3"), "Hello &amp; welcome &lt;3");
  assert.equal(sanitizeHtml(""), "");
  assert.equal(sanitizeHtml(null), "");
});

test("allowed formatting tags survive, with only allowed attributes", () => {
  const input =
    '<h2>Title</h2><p>Some <strong>bold</strong> and <em>italic</em> text.</p><ul><li>One</li><li>Two</li></ul>';
  assert.equal(sanitizeHtml(input), input);
});

test("script, style, form and object tags are removed entirely, including contents", () => {
  assert.equal(
    sanitizeHtml('Safe<script>alert("x")</script> text'),
    "Safe text",
  );
  assert.equal(
    sanitizeHtml('A<style>.x{color:red}</style>B'),
    "AB",
  );
  assert.equal(
    sanitizeHtml('A<object data="x">fallback</object>B'),
    "AB",
  );
});

test("event handlers, style attributes and javascript: URLs are stripped", () => {
  assert.equal(
    sanitizeHtml('<p onclick="evil()" style="color:red">Hi</p>'),
    "<p>Hi</p>",
  );
  assert.equal(
    sanitizeHtml('<a href="javascript:alert(1)">click</a>'),
    '<a target="_blank" rel="noopener noreferrer">click</a>',
  );
  assert.equal(
    sanitizeHtml('<img src="/a.png" onerror="alert(1)" alt="pic">'),
    '<img src="/a.png" alt="pic" />',
  );
});

test("safe links keep href and gain noopener; images keep safe src", () => {
  assert.equal(
    sanitizeHtml('<a href="https://example.com">Example</a>'),
    '<a href="https://example.com" target="_blank" rel="noopener noreferrer">Example</a>',
  );
  assert.equal(
    sanitizeHtml('<img src="https://example.com/a.png" alt="A">'),
    '<img src="https://example.com/a.png" alt="A" />',
  );
});

test("iframes are allowed only for YouTube/Vimeo", () => {
  const yt =
    '<iframe src="https://www.youtube.com/embed/abc123" title="Video"></iframe>';
  assert.equal(sanitizeHtml(yt), yt.replace("></iframe>", ' frameborder="0" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"></iframe>'));
  assert.equal(
    sanitizeHtml('<iframe src="https://evil.example.com/x"></iframe>'),
    "",
  );
});

test("unknown tags are dropped but their text is kept", () => {
  assert.equal(
    sanitizeHtml('<div>hello <span>world</span></div>'),
    "hello world",
  );
  assert.equal(sanitizeHtml("<custom-tag>kept</custom-tag>"), "kept");
});

test("tables survive with numeric colspan only", () => {
  assert.equal(
    sanitizeHtml(
      "<table><tr><th>Head</th></tr><tr><td colspan=\"2\">Cell</td></tr></table>",
    ),
    "<table><tr><th>Head</th></tr><tr><td colspan=\"2\">Cell</td></tr></table>",
  );
});

test("unclosed tags are closed; isCleanHtml detects dirty input", () => {
  assert.equal(sanitizeHtml("<p>open"), "<p>open</p>");
  assert.equal(isCleanHtml("<p>clean</p>"), true);
  assert.equal(isCleanHtml('<p onclick="x()">dirty</p>'), false);
});
