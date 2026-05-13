"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

type ReadOnlyTipTapProps = {
  content: Record<string, unknown> | null;
};

export function ReadOnlyTipTap({ content }: ReadOnlyTipTapProps) {
  const editor = useEditor(
    {
      extensions: [StarterKit],
      content: content ?? undefined,
      editable: false,
      immediatelyRender: false,
      editorProps: {
        attributes: {
          class:
            "prose prose-neutral dark:prose-invert max-w-none min-h-0 px-0 py-0 focus:outline-none",
        },
      },
    },
    []
  );

  if (!editor) {
    return null;
  }

  return (
    <div className="prose prose-neutral dark:prose-invert max-w-none">
      <EditorContent editor={editor} />
    </div>
  );
}
