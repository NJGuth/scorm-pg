"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import Heading from "@tiptap/extension-heading";
import Document from "@tiptap/extension-document";
import Text from "@tiptap/extension-text";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import { Extension } from "@tiptap/core";

const TITLE_CHARACTER_LIMIT = 140;

/**
 * Custom document schema that only allows a single heading node.
 */
const TitleDocument = Document.extend({
  content: "heading",
});

/**
 * Prevents Enter from creating new lines and blocks all type-changing shortcuts.
 */
const SingleLine = Extension.create({
  name: "singleLine",

  addKeyboardShortcuts() {
    return {
      Enter: () => true,
      "Shift-Enter": () => true,
      "Mod-Shift-1": () => true,
      "Mod-Shift-2": () => true,
      "Mod-Shift-3": () => true,
      "Mod-Shift-4": () => true,
      "Mod-Shift-5": () => true,
      "Mod-Shift-6": () => true,
    };
  },
});

type TitleEditorProps = {
  initialContent?: string;
  onUpdate?: (title: string) => void;
  onBlur?: () => void;
};

export function TitleEditor({ initialContent, onUpdate, onBlur }: TitleEditorProps = {}) {
  const editor = useEditor({
    extensions: [
      TitleDocument,
      Heading.configure({ levels: [1] }),
      Text,
      Placeholder.configure({
        placeholder: "Add a Title",
        emptyEditorClass: "is-editor-empty",
        emptyNodeClass: "is-empty",
      }),
      CharacterCount.configure({ limit: TITLE_CHARACTER_LIMIT }),
      SingleLine,
    ],
    content: initialContent
      ? { type: "doc", content: [{ type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: initialContent }] }] }
      : undefined,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      onUpdate?.(editor.getText());
    },
    onBlur: () => {
      onBlur?.();
    },
    editorProps: {
      attributes: {
        class: "tiptap-title typography max-w-none focus:outline-none",
      },
    },
  });

  if (!editor) {
    return null;
  }

  return <EditorContent editor={editor} />;
}
