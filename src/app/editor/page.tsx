"use client";

import { MinimalEditor } from "@/components/tiptap/MinimalEditor";

export default function EditorPage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-4 p-6">
      <h1 className="text-2xl font-bold tracking-tight">Editor</h1>
      <MinimalEditor />
    </div>
  );
}
