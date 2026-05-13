"use client";

import { RichEditor } from "./RichEditor";
import { updateLessonContent } from "@/lib/actions/lesson";
import { useUnsavedEditor } from "@/lib/unsaved-editor-context";

type LessonEditorProps = {
  lessonId: string;
  initialContent: Record<string, unknown> | null;
};

export function LessonEditor({ lessonId, initialContent }: LessonEditorProps) {
  const unsaved = useUnsavedEditor();
  return (
    <RichEditor
      entityKey={lessonId}
      initialContent={initialContent}
      onSave={async (content) => updateLessonContent(lessonId, content)}
      onDirtyChange={unsaved?.setDirty}
      onRequestSaveRef={unsaved?.requestSaveRef}
    />
  );
}
