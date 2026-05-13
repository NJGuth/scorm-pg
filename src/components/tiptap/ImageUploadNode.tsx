"use client";

import { useState, useCallback, useRef } from "react";
import { NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import { ImageIcon, Loader2Icon, AlertCircleIcon } from "lucide-react";
import { useUploadThing } from "@/lib/uploadthing-components";

type UploadState = "idle" | "uploading" | "error";

export function ImageUploadNode({ editor, getPos }: NodeViewProps) {
  const [state, setState] = useState<UploadState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const { startUpload } = useUploadThing("imageUploader");

  const uploadFile = useCallback(
    async (file: File) => {
      setState("uploading");
      setError(null);

      try {
        const result = await startUpload([file]);
        const uploaded = result?.[0];
        // Try ufsUrl first, then fall back to deprecated url, then serverData
        const url =
          uploaded?.ufsUrl ||
          uploaded?.url ||
          (uploaded?.serverData as { url?: string } | undefined)?.url;

        if (!url) {
          console.error(
            "[ImageUpload] No URL in response. Full result:",
            JSON.stringify(result)
          );
          throw new Error("Upload failed — no URL returned");
        }

        // Replace the upload placeholder with an image node using a direct
        // transaction so the attrs are guaranteed to be set in one step.
        const pos = getPos();
        if (typeof pos === "number") {
          const { tr, schema } = editor.state;
          const imageNode = schema.nodes.image?.create({
            src: url,
            alt: file.name,
          });

          if (imageNode) {
            tr.replaceWith(pos, pos + 1, imageNode);
            editor.view.dispatch(tr);
          }
        }
      } catch (err) {
        setState("error");
        setError(err instanceof Error ? err.message : "Upload failed");
      }
    },
    [editor, getPos, startUpload]
  );

  const handleFiles = useCallback(
    (files: FileList | null) => {
      const file = files?.[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        setState("error");
        setError("Please select an image file");
        return;
      }
      uploadFile(file);
    },
    [uploadFile]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      handleFiles(e.dataTransfer.files);
    },
    [handleFiles]
  );

  return (
    <NodeViewWrapper data-image-upload="">
      <div
        className={`image-upload-zone ${dragOver ? "drag-over" : ""} ${state === "error" ? "has-error" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => {
          if (state !== "uploading") inputRef.current?.click();
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />

        {state === "idle" && (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <ImageIcon className="size-8" />
            <p className="text-sm">Drop an image here, or click to browse</p>
          </div>
        )}

        {state === "uploading" && (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <Loader2Icon className="size-8 animate-spin" />
            <p className="text-sm">Uploading...</p>
          </div>
        )}

        {state === "error" && (
          <div className="flex flex-col items-center gap-2 text-destructive">
            <AlertCircleIcon className="size-8" />
            <p className="text-sm">{error}</p>
            <p className="text-xs text-muted-foreground">
              Click to try again
            </p>
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}
