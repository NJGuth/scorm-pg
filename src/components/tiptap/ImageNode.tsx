"use client";

import { NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import { Trash2Icon, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteMediaByUrl } from "@/app/(studio)/media/actions";

export function ImageNode({ node, editor, selected, getPos }: NodeViewProps) {
  const { src, alt } = node.attrs;

  const handleDelete = async () => {
    const pos = getPos();
    if (typeof pos === "number") {
      editor.chain().focus().deleteRange({ from: pos, to: pos + 1 }).run();
    }
    // Delete from UploadThing in the background
    if (src) {
      deleteMediaByUrl(src);
    }
  };

  return (
    <NodeViewWrapper className="relative group">
      {src ? (
        <img
          src={src}
          alt={alt ?? ""}
          className={`tiptap-image ${selected ? "selected" : ""}`}
        />
      ) : (
        <div
          className={`flex items-center justify-center gap-2 rounded-lg border-2 border-dashed py-10 text-muted-foreground ${
            selected ? "border-primary" : "border-border"
          }`}
        >
          <ImageIcon className="size-5" />
          <span className="text-sm">Image unavailable — source missing</span>
        </div>
      )}
      <Button
        type="button"
        variant="secondary"
        size="icon"
        className="absolute top-2 right-2 size-8 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
        onClick={handleDelete}
        title="Remove image"
      >
        <Trash2Icon className="size-4" />
      </Button>
    </NodeViewWrapper>
  );
}
