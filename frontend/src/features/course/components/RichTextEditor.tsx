"use client";

import React, { useCallback } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Youtube from "@tiptap/extension-youtube";
import { Table } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableHeader from "@tiptap/extension-table-header";
import TableCell from "@tiptap/extension-table-cell";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Heading3,
  Link as LinkIcon,
  Image as ImageIcon,
  Video as VideoIcon,
  Table as TableIcon,
  Undo2,
  Redo2,
} from "lucide-react";
import { cn } from "@/utils/cn";

/**
 * Rich-text lesson editor (TipTap 2 — maintained, React 18 compatible).
 *
 * Why TipTap: the lesson content field already stores HTML
 * (`Lesson.content`, rendered by LessonPlayer), so the editor must
 * produce clean HTML. TipTap is the standard maintained editor for
 * React that does that, with heading/paragraph, bold/italic/
 * underline, lists, links, images, YouTube embeds and tables — the
 * exact set the handoff asks for — without pulling in a heavy
 * all-in-one bundle. It is client-only by construction (this file
 * is "use client" and is only rendered from client components).
 *
 * Safety: editor output is HTML, but it is never rendered raw.
 * LessonPlayer sanitizes it with `sanitizeHtml` before rendering,
 * so pasted `<script>` / `onerror` / `javascript:` content can
 * never execute for a learner. Image and video inserts accept URLs
 * only — there is no file upload in this editor (lesson materials
 * upload via CourseMaterialForm instead).
 */

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  disabled?: boolean;
  placeholder?: string;
  label?: string;
}

const toolbarButton =
  "flex h-8 min-w-8 items-center justify-center rounded-[6px] px-1.5 text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/30 disabled:cursor-not-allowed disabled:opacity-40";
const toolbarButtonActive =
  "bg-[#FFF7ED] text-[#C2410C] ring-1 ring-[#FF7A00]/30";

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  disabled = false,
  placeholder = "Write the lesson content…",
  label,
}) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        // TipTap v3 StarterKit bundles Link and Underline; both are added
        // explicitly below with custom configuration.
        link: false,
        underline: false,
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        // Only http(s) links can be inserted; javascript: is rejected.
        validate: (href) => /^https?:\/\//.test(href),
      }),
      Image.configure({ inline: false }),
      Youtube.configure({ width: 640, height: 360 }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: value || "",
    editable: !disabled,
    onUpdate: ({ editor: next }) => {
      onChange(next.getHTML());
    },
    editorProps: {
      attributes: {
        class:
          "rich-text-content min-h-[260px] px-4 py-3 text-sm leading-7 text-[#1E293B] outline-none",
        "aria-label": label ?? "Lesson content",
      },
    },
  });

  // Keep the editor in sync when the parent loads a different lesson.
  const previousValue = React.useRef(value);
  React.useEffect(() => {
    if (editor && value !== previousValue.current) {
      previousValue.current = value;
      const current = editor.getHTML();
      if (current !== value) editor.commands.setContent(value || "", { emitUpdate: false });
    }
  }, [editor, value]);

  const promptForUrl = useCallback(
    (title: string, placeholder: string): string | null => {
      const url = window.prompt(title, placeholder);
      if (url === null) return null;
      const trimmed = url.trim();
      if (!trimmed) return null;
      if (!/^https?:\/\//.test(trimmed)) {
        window.alert("Links must start with http:// or https://.");
        return null;
      }
      return trimmed;
    },
    [],
  );

  const setLink = useCallback(() => {
    if (!editor) return;
    const previous = editor.getAttributes("link").href as string | undefined;
    const url = promptForUrl("Link URL", previous || "https://");
    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }, [editor, promptForUrl]);

  const addImage = useCallback(() => {
    if (!editor) return;
    const url = promptForUrl(
      "Image URL",
      "https://example.com/image.png",
    );
    if (url) editor.chain().focus().setImage({ src: url }).run();
  }, [editor, promptForUrl]);

  const addVideo = useCallback(() => {
    if (!editor) return;
    const url = promptForUrl(
      "YouTube or Vimeo URL",
      "https://www.youtube.com/watch?v=…",
    );
    if (url) editor.chain().focus().setYoutubeVideo({ src: url }).run();
  }, [editor, promptForUrl]);

  if (!editor) {
    return (
      <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 text-sm text-[#64748B]">
        Loading editor…
      </div>
    );
  }

  const btn = (active: boolean) =>
    cn(toolbarButton, active && toolbarButtonActive);

  return (
    <div className="overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white shadow-sm focus-within:border-[#FF7A00]/50 focus-within:ring-2 focus-within:ring-[#FF7A00]/15">
      {/* Toolbar — sticks below the shell top bar (h-16) while the
          editor is scrolled through a long lesson, so formatting stays
          in reach. The outer card's overflow-hidden bounds the sticky
          range to this editor. */}
      <div
        className="sticky top-16 z-10 flex flex-wrap items-center gap-0.5 border-b border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1.5"
        role="toolbar"
        aria-label="Formatting"
      >
        <button
          type="button"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={disabled || !editor.can().undo()}
          className={toolbarButton}
          aria-label="Undo"
          title="Undo"
        >
          <Undo2 size={15} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={disabled || !editor.can().redo()}
          className={toolbarButton}
          aria-label="Redo"
          title="Redo"
        >
          <Redo2 size={15} />
        </button>
        <span className="mx-1 h-5 w-px bg-[#E2E8F0]" aria-hidden="true" />
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          disabled={disabled}
          className={btn(editor.isActive("heading", { level: 1 }))}
          aria-label="Heading 1"
          aria-pressed={editor.isActive("heading", { level: 1 })}
          title="Heading 1"
        >
          <Heading1 size={15} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          disabled={disabled}
          className={btn(editor.isActive("heading", { level: 2 }))}
          aria-label="Heading 2"
          aria-pressed={editor.isActive("heading", { level: 2 })}
          title="Heading 2"
        >
          <Heading2 size={15} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          disabled={disabled}
          className={btn(editor.isActive("heading", { level: 3 }))}
          aria-label="Heading 3"
          aria-pressed={editor.isActive("heading", { level: 3 })}
          title="Heading 3"
        >
          <Heading3 size={15} />
        </button>
        <span className="mx-1 h-5 w-px bg-[#E2E8F0]" aria-hidden="true" />
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          disabled={disabled}
          className={btn(editor.isActive("bold"))}
          aria-label="Bold"
          aria-pressed={editor.isActive("bold")}
          title="Bold"
        >
          <Bold size={15} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          disabled={disabled}
          className={btn(editor.isActive("italic"))}
          aria-label="Italic"
          aria-pressed={editor.isActive("italic")}
          title="Italic"
        >
          <Italic size={15} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          disabled={disabled}
          className={btn(editor.isActive("underline"))}
          aria-label="Underline"
          aria-pressed={editor.isActive("underline")}
          title="Underline"
        >
          <UnderlineIcon size={15} />
        </button>
        <span className="mx-1 h-5 w-px bg-[#E2E8F0]" aria-hidden="true" />
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          disabled={disabled}
          className={btn(editor.isActive("bulletList"))}
          aria-label="Bullet list"
          aria-pressed={editor.isActive("bulletList")}
          title="Bullet list"
        >
          <List size={15} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          disabled={disabled}
          className={btn(editor.isActive("orderedList"))}
          aria-label="Numbered list"
          aria-pressed={editor.isActive("orderedList")}
          title="Numbered list"
        >
          <ListOrdered size={15} />
        </button>
        <span className="mx-1 h-5 w-px bg-[#E2E8F0]" aria-hidden="true" />
        <button
          type="button"
          onClick={setLink}
          disabled={disabled}
          className={btn(editor.isActive("link"))}
          aria-label="Insert link"
          title="Insert link"
        >
          <LinkIcon size={15} />
        </button>
        <button
          type="button"
          onClick={addImage}
          disabled={disabled}
          className={toolbarButton}
          aria-label="Insert image by URL"
          title="Insert image by URL"
        >
          <ImageIcon size={15} />
        </button>
        <button
          type="button"
          onClick={addVideo}
          disabled={disabled}
          className={toolbarButton}
          aria-label="Embed YouTube or Vimeo video"
          title="Embed YouTube or Vimeo video"
        >
          <VideoIcon size={15} />
        </button>
        <button
          type="button"
          onClick={() =>
            editor
              .chain()
              .focus()
              .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
              .run()
          }
          disabled={disabled}
          className={toolbarButton}
          aria-label="Insert table"
          title="Insert table"
        >
          <TableIcon size={15} />
        </button>
      </div>

      {/* Editing surface */}
      <EditorContent editor={editor} placeholder={placeholder} />

      <p className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-xs leading-5 text-[#64748B]">
        Content is saved as structured text and shown to learners after
        review. Links and embedded videos must use http(s) addresses;
        images are added by URL for now — file upload is not available
        yet (see the material upload notice).
      </p>
    </div>
  );
};
