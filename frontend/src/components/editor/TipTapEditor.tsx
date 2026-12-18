'use client';

import React, { useRef, useEffect } from 'react';
import { useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import LinkExtension from '@tiptap/extension-link';
import ImageExtension from '@tiptap/extension-image';
import { Table } from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Youtube from '@tiptap/extension-youtube';
import Mathematics from '@tiptap/extension-mathematics';
import {
  Bold, Italic, Underline, List, ListOrdered, Heading2, Quote, Code,
  Link as LinkIcon, Image as ImageIcon, Table as TableIcon, Undo, Redo, ArrowUp, Video, Sigma
} from 'lucide-react';

interface TipTapEditorProps {
  initialContent?: string;
  onUpdate: (content: string) => void;
  placeholder?: string;
  className?: string;
}

export function TipTapEditor({
  initialContent = '',
  onUpdate,
  placeholder = 'Start typing here...',
  className = '',
}: TipTapEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  const editor = useEditor({
    extensions: [
      // TipTap v3 StarterKit bundles Link; it is added explicitly below.
      StarterKit.configure({ link: false }),
      LinkExtension.configure({
        HTMLAttributes: {
          class: 'link',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
      }),
      ImageExtension.configure({
        HTMLAttributes: {
          class: 'my-image',
        },
      }),
      Table,
      TableRow,
      TableCell,
      TableHeader,
      Youtube.configure({
        autoplay: false,
      }),
      Mathematics,
    ],
    content: initialContent,
    onUpdate: ({ editor }) => {
      onUpdate(editor.getHTML());
    },
    onCreate: ({ editor }) => {
      if (!initialContent) {
        editor.commands.clearContent();
      }
    },
  });

  // Mount the editor to the DOM
  useEffect(() => {
    if (editor && editorRef.current) {
      editor.mount(editorRef.current);
    }
  }, [editor]);

  if (!editor) {
    return (
      <div className="border border-light-border rounded-lg bg-light-surface">
        <div className="p-4 text-center text-light-on-surface-muted">
          Editor loading...
        </div>
      </div>
    );
  }

  const toggleBold = () => {
    editor.chain().focus().toggleBold().run();
  };

  const toggleItalic = () => {
    editor.chain().focus().toggleItalic().run();
  };

  const toggleUnderline = () => {
    editor.chain().focus().toggleUnderline().run();
  };

  const toggleHeading = (level: 1 | 2) => {
    editor.chain().focus().toggleHeading({ level }).run();
  };

  const toggleBulletList = () => {
    editor.chain().focus().toggleBulletList().run();
  };

  const toggleOrderedList = () => {
    editor.chain().focus().toggleOrderedList().run();
  };

  const toggleBlockquote = () => {
    editor.chain().focus().toggleBlockquote().run();
  };

  const toggleCodeBlock = () => {
    editor.chain().focus().toggleCodeBlock().run();
  };

  const setLink = () => {
    const url = window.prompt('Enter URL');
    if (url) {
      editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
    }
  };

  const addImage = () => {
    const url = window.prompt('Enter image URL');
    if (url) {
      editor.chain().focus().setImage({ src: url }).run();
    }
  };

  const addTable = () => {
    const rows = parseInt(window.prompt('Number of rows (1-10)', '3') || '3');
    const cols = parseInt(window.prompt('Number of columns (1-10)', '3') || '3');
    if (rows > 0 && cols > 0 && rows <= 10 && cols <= 10) {
      // Create a simple table using HTML
      let tableHTML = '<table style="width:100%;border-collapse:collapse;">';
      for (let i = 0; i < rows; i++) {
        tableHTML += '<tr>';
        for (let j = 0; j < cols; j++) {
          if (i === 0) {
            tableHTML += '<th style="border:1px solid #ccc;padding:8px;background:#f5f5f5;">Header</th>';
          } else {
            tableHTML += '<td style="border:1px solid #ccc;padding:8px;"></td>';
          }
        }
        tableHTML += '</tr>';
      }
      tableHTML += '</table>';
      editor.chain().focus().insertContent(tableHTML).run();
    }
  };

  const addYoutube = () => {
    const url = window.prompt('Enter YouTube URL');
    if (url) {
      editor.chain().focus().setYoutubeVideo({ src: url }).run();
    }
  };

  const toggleMath = () => {
    const latex = window.prompt('Enter LaTeX equation (e.g., \\int_0^1 x^2 dx)', '');
    if (latex !== null && latex.trim()) {
      // Insert as display math block with $$ delimiters
      editor.chain().focus().insertContent(`$$${latex}$$`).run();
    }
  };

  const isActive = (extension: string) => editor.isActive(extension as unknown as string);

  return (
    <div className={`flex flex-col ${className}`}>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 p-2 border-b border-light-border bg-light-surface-subtle rounded-t-lg">
        <button
          type="button"
          onClick={() => editor.chain().focus().insertContent('<h1>Heading 1</h1>').run()}
          className="p-1 rounded hover:bg-light-surface flex items-center justify-center text-light-on-surface-muted"
          title="Insert Heading 1"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => toggleHeading(2)}
          className="p-1 rounded hover:bg-light-surface flex items-center justify-center text-light-on-surface-muted"
          title="Heading 2"
        >
          <Heading2 className="w-4 h-4" />
        </button>
        <div className="w-px h-6 bg-light-border mx-1" />
        <button
          type="button"
          onClick={toggleBold}
          className={`p-1 rounded hover:bg-light-surface flex items-center justify-center ${
            isActive('bold') ? 'bg-primary-light text-primary' : 'text-light-on-surface-muted'
          }`}
          title="Bold"
        >
          <Bold className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={toggleItalic}
          className={`p-1 rounded hover:bg-light-surface flex items-center justify-center ${
            isActive('italic') ? 'bg-primary-light text-primary' : 'text-light-on-surface-muted'
          }`}
          title="Italic"
        >
          <Italic className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={toggleUnderline}
          className={`p-1 rounded hover:bg-light-surface flex items-center justify-center ${
            isActive('underline') ? 'bg-primary-light text-primary' : 'text-light-on-surface-muted'
          }`}
          title="Underline"
        >
          <Underline className="w-4 h-4" />
        </button>
        <div className="w-px h-6 bg-light-border mx-1" />
        <button
          type="button"
          onClick={toggleBulletList}
          className={`p-1 rounded hover:bg-light-surface flex items-center justify-center ${
            isActive('bulletList') ? 'bg-primary-light text-primary' : 'text-light-on-surface-muted'
          }`}
          title="Bullet List"
        >
          <List className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={toggleOrderedList}
          className={`p-1 rounded hover:bg-light-surface flex items-center justify-center ${
            isActive('orderedList') ? 'bg-primary-light text-primary' : 'text-light-on-surface-muted'
          }`}
          title="Numbered List"
        >
          <ListOrdered className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={toggleBlockquote}
          className={`p-1 rounded hover:bg-light-surface flex items-center justify-center ${
            isActive('blockquote') ? 'bg-primary-light text-primary' : 'text-light-on-surface-muted'
          }`}
          title="Blockquote"
        >
          <Quote className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={toggleCodeBlock}
          className={`p-1 rounded hover:bg-light-surface flex items-center justify-center ${
            isActive('codeBlock') ? 'bg-primary-light text-primary' : 'text-light-on-surface-muted'
          }`}
          title="Code Block"
        >
          <Code className="w-4 h-4" />
        </button>
        <div className="w-px h-6 bg-light-border mx-1" />
        <button
          type="button"
          onClick={addYoutube}
          className="p-1 rounded hover:bg-light-surface flex items-center justify-center text-light-on-surface-muted"
          title="Insert YouTube Video"
        >
          <Video className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={toggleMath}
          className="p-1 rounded hover:bg-light-surface flex items-center justify-center text-light-on-surface-muted"
          title="Insert Math Equation"
        >
          <Sigma className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={addTable}
          className="p-1 rounded hover:bg-light-surface flex items-center justify-center text-light-on-surface-muted"
          title="Insert Table"
        >
          <TableIcon className="w-4 h-4" />
        </button>
        <div className="w-px h-6 bg-light-border mx-1" />
        <button
          type="button"
          onClick={setLink}
          className="p-1 rounded hover:bg-light-surface flex items-center justify-center text-light-on-surface-muted"
          title="Insert Link"
        >
          <LinkIcon className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={addImage}
          className="p-1 rounded hover:bg-light-surface flex items-center justify-center text-light-on-surface-muted"
          title="Insert Image"
        >
          <ImageIcon className="w-4 h-4" />
        </button>
        <div className="w-px h-6 bg-light-border mx-1" />
        <button
          type="button"
          onClick={() => editor.chain().focus().undo().run()}
          className="p-1 rounded hover:bg-light-surface flex items-center justify-center text-light-on-surface-muted disabled:opacity-50"
          title="Undo"
          disabled={!editor.can().undo()}
        >
          <Undo className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().redo().run()}
          className="p-1 rounded hover:bg-light-surface flex items-center justify-center text-light-on-surface-muted disabled:opacity-50"
          title="Redo"
          disabled={!editor.can().redo()}
        >
          <Redo className="w-4 h-4" />
        </button>
      </div>

      {/* Editor Content */}
      <div
        ref={editorRef}
        data-placeholder={placeholder}
        className="prose prose-sm max-w-none focus:outline-none p-3 overflow-y-auto"
        style={{
          fontSize: '14px',
          lineHeight: 1.6,
        }}
      />

      {/* Bottom border */}
      <div className="h-px bg-light-border"></div>
    </div>
  );
}