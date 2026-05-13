"use client";

import { useCallback, useEffect, useRef, useState, useMemo } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import { SlashCommandExtension } from "@/lib/tiptap/slash-command";
import type { SlashCommandProps } from "@/lib/tiptap/slash-command";
import { BubbleMenuToolbar } from "./BubbleMenuToolbar";
import { SlashCommandDropdown } from "./SlashCommandDropdown";

const PLACEHOLDER = "Write something, or type / for commands…";

function jsonEqual(a: Record<string, unknown> | null, b: Record<string, unknown> | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

type RichEditorProps = {
  initialContent: Record<string, unknown> | null;
  onSave: (content: Record<string, unknown>) => Promise<{ success: boolean }>;
  entityKey?: string;
  onDirtyChange?: (dirty: boolean) => void;
  onRequestSaveRef?: React.MutableRefObject<(() => Promise<void>) | null>;
};

export function RichEditor({
  initialContent,
  onSave,
  entityKey = "default",
  onDirtyChange,
  onRequestSaveRef,
}: RichEditorProps) {
  const [slashProps, setSlashProps] = useState<SlashCommandProps | null>(null);
  const slashCallbackRef = useRef<(p: SlashCommandProps | null) => void>(
    () => {}
  );
  slashCallbackRef.current = setSlashProps;
  const savedSnapshotRef = useRef<Record<string, unknown> | null>(initialContent ?? null);
  const [isDirty, setDirtyState] = useState(false);

  const extensions = useMemo(
    () => [
      StarterKit,
      Placeholder.configure({
        placeholder: PLACEHOLDER,
        emptyEditorClass: "is-editor-empty",
      }),
      TaskList,
      TaskItem,
      SlashCommandExtension.configure({
        getOnPropsChange: () => slashCallbackRef,
      }),
    ],
    []
  );

  const editor = useEditor(
    {
      extensions,
      content: initialContent ?? undefined,
      immediatelyRender: false,
      editorProps: {
        attributes: {
          class:
            "tiptap-editor prose prose-neutral dark:prose-invert max-w-none min-h-full px-4 py-3 focus:outline-none",
        },
      },
    },
    [entityKey]
  );

  const requestSave = useCallback(async () => {
    if (!editor) return;
    const json = editor.getJSON();
    const result = await onSave(json);
    if (result.success) {
      savedSnapshotRef.current = json;
      setDirtyState(false);
    }
  }, [editor, onSave]);

  useEffect(() => {
    savedSnapshotRef.current = initialContent ?? null;
  }, [initialContent, entityKey]);

  useEffect(() => {
    if (!editor) return;
    const checkDirty = () => {
      const current = editor.getJSON();
      const dirty = !jsonEqual(current, savedSnapshotRef.current);
      setDirtyState(dirty);
      onDirtyChange?.(dirty);
    };
    editor.on("update", checkDirty);
    checkDirty();
    return () => {
      editor.off("update", checkDirty);
    };
  }, [editor, onDirtyChange]);

  useEffect(() => {
    if (!onRequestSaveRef) return;
    onRequestSaveRef.current = requestSave;
    return () => {
      onRequestSaveRef.current = null;
    };
  }, [onRequestSaveRef, requestSave]);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "Do you want to save the changes?";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  if (!editor) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center rounded-md border border-border bg-muted/30 text-muted-foreground">
        Loading editor…
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-border bg-background">
        <div className="min-h-0 flex-1 overflow-auto">
          <EditorContent editor={editor} />
        </div>
        <BubbleMenuToolbar editor={editor} />
        <SlashCommandDropdown props={slashProps} />
      </div>
    </div>
  );
}
