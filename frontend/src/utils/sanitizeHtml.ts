/**
 * HTML sanitizer for educator-authored lesson content.
 *
 * Lesson content is stored by the backend as an opaque text field
 * (`Lesson.Content`) and is rendered to learners with
 * `dangerouslySetInnerHTML` in LessonPlayer — previously with no
 * sanitization at all, so a pasted `<script>` or `onerror` handler
 * would execute in a learner's browser.
 *
 * This is a small, pure-TypeScript allowlist sanitizer (no DOM
 * dependency, so it runs in the browser, on the server, and under
 * `node --test`). It is deliberately strict:
 *
 * - Only the tags/attributes in the allowlists below survive.
 * - Event-handler attributes (`on*`), `style`, `class`, `id` and
 *   `javascript:` / `data:` (except `data:image/*`) URLs are removed.
 * - `<iframe>` is allowed only for YouTube / Vimeo embeds; every
 *   other iframe is dropped (its children are kept as text).
 * - `<script>`, `<style>`, `<form>`, `<object>`, `<embed>` and
 *   `<input>` are removed entirely, including their contents.
 * - Unclosed or malformed tags are handled conservatively: unknown
 *   constructs are dropped, text is kept.
 *
 * It is not a replacement for server-side validation — the backend
 * should re-validate lesson content — but it closes the rendering
 * hole on every surface that displays lesson content.
 */

const ALLOWED_TAGS: Record<string, string[]> = {
  h1: [],
  h2: [],
  h3: [],
  p: [],
  strong: [],
  b: [],
  em: [],
  i: [],
  u: [],
  s: [],
  ul: [],
  ol: [],
  li: [],
  a: ["href", "title"],
  img: ["src", "alt", "title"],
  blockquote: [],
  pre: [],
  code: [],
  hr: [],
  br: [],
  table: [],
  thead: [],
  tbody: [],
  tr: [],
  th: ["colspan", "rowspan"],
  td: ["colspan", "rowspan"],
  iframe: ["src", "title", "allowfullscreen"],
};

/** Tags whose entire subtree is discarded (no text kept). */
const DROP_ENTIRELY = new Set([
  "script",
  "style",
  "form",
  "object",
  "embed",
  "input",
  "link",
  "meta",
  "title",
  "base",
  "noscript",
]);

const VOID_TAGS = new Set(["hr", "br", "img"]);

const EMBED_HOSTS = new Set([
  "www.youtube.com",
  "youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
  "player.vimeo.com",
  "vimeo.com",
  "www.vimeo.com",
]);

function isSafeUrl(url: string): boolean {
  const value = url.trim();
  if (!value) return false;
  const lower = value.toLowerCase();
  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("vbscript:") ||
    lower.startsWith("data:text/") ||
    lower.startsWith("data:application/")
  ) {
    return false;
  }
  if (lower.startsWith("data:image/")) return true;
  return (
    lower.startsWith("http://") ||
    lower.startsWith("https://") ||
    lower.startsWith("/") ||
    lower.startsWith("#") ||
    lower.startsWith("mailto:")
  );
}

function isSafeEmbedUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      EMBED_HOSTS.has(parsed.hostname.toLowerCase())
    );
  } catch {
    return false;
  }
}

function escapeText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

interface ParsedAttr {
  name: string;
  value: string;
}

/** Parse attributes out of a tag's inner text (after the tag name). */
function parseAttrs(raw: string): ParsedAttr[] {
  const attrs: ParsedAttr[] = [];
  // name="value" | name='value' | name=value | name (boolean)
  const re =
    /([a-zA-Z][a-zA-Z0-9_-]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(raw)) !== null) {
    const name = match[1].toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? "";
    attrs.push({ name, value });
  }
  return attrs;
}

/**
 * Sanitize an HTML fragment, returning safe HTML. Plain text (no tags)
 * passes through escaped. Anything not on the allowlist is removed.
 */
export function sanitizeHtml(input: string | null | undefined): string {
  if (!input) return "";
  let out = "";
  let i = 0;
  const open: string[] = [];
  // Depth of a DROP_ENTIRELY subtree we are currently skipping.
  let dropDepth = 0;
  let dropTag = "";

  while (i < input.length) {
    const lt = input.indexOf("<", i);
    if (lt === -1) {
      if (dropDepth === 0) out += escapeText(input.slice(i));
      break;
    }
    if (lt > i && dropDepth === 0) out += escapeText(input.slice(i, lt));

    // HTML comment — drop it.
    if (input.startsWith("<!--", lt)) {
      const end = input.indexOf("-->", lt + 4);
      i = end === -1 ? input.length : end + 3;
      continue;
    }

    const gt = input.indexOf(">", lt);
    if (gt === -1) {
      // Unterminated tag: treat the rest as text.
      if (dropDepth === 0) out += escapeText(input.slice(lt));
      break;
    }

    const inner = input.slice(lt + 1, gt).trim();
    i = gt + 1;
    if (!inner) continue;

    const isClosing = inner.startsWith("/");
    const nameMatch = /^\/?\s*([a-zA-Z][a-zA-Z0-9]*)/.exec(inner);
    if (!nameMatch) continue;
    const tag = nameMatch[1].toLowerCase();

    if (isClosing) {
      if (dropDepth > 0) {
        if (tag === dropTag) dropDepth -= 1;
        continue;
      }
      // Close the matching open tag (and anything opened after it).
      const idx = open.lastIndexOf(tag);
      if (idx !== -1) {
        for (let j = open.length - 1; j >= idx; j--) {
          out += `</${open[j]}>`;
        }
        open.length = idx;
      }
      continue;
    }

    if (dropDepth > 0) {
      if (DROP_ENTIRELY.has(tag)) dropDepth += 1;
      continue;
    }

    if (DROP_ENTIRELY.has(tag)) {
      if (!VOID_TAGS.has(tag)) {
        dropDepth = 1;
        dropTag = tag;
      }
      continue;
    }

    const allowedAttrs = ALLOWED_TAGS[tag];
    if (!allowedAttrs) {
      // Unknown tag: drop the tag itself, keep its text content.
      continue;
    }

    const attrs = parseAttrs(inner.slice(nameMatch[0].length));
    const kept: string[] = [];
    for (const attr of attrs) {
      if (!allowedAttrs.includes(attr.name)) continue;
      if (attr.name === "href" || attr.name === "src") {
        if (tag === "iframe") {
          if (!isSafeEmbedUrl(attr.value)) continue;
        } else if (!isSafeUrl(attr.value)) {
          continue;
        }
      }
      if (attr.name === "colspan" || attr.name === "rowspan") {
        if (!/^\d{1,2}$/.test(attr.value)) continue;
      }
      kept.push(`${attr.name}="${escapeAttr(attr.value)}"`);
    }
    if (tag === "a") {
      kept.push('target="_blank"');
      kept.push('rel="noopener noreferrer"');
    }
    if (tag === "iframe") {
      // An embed without a trusted src is useless — drop the tag
      // entirely instead of emitting an empty iframe.
      if (!kept.some((a) => a.startsWith("src="))) continue;
      kept.push('frameborder="0"');
      kept.push('allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"');
    }

    const selfClosing = inner.endsWith("/") || VOID_TAGS.has(tag);
    out += `<${tag}${kept.length ? " " + kept.join(" ") : ""}${selfClosing ? " /" : ""}>`;
    if (!selfClosing) open.push(tag);
  }

  // Close anything left open.
  for (let j = open.length - 1; j >= 0; j--) {
    out += `</${open[j]}>`;
  }
  return out;
}

/** True when the value contains no markup that sanitizeHtml would change. */
export function isCleanHtml(input: string): boolean {
  return sanitizeHtml(input) === input;
}
