"use client";

import { useState, useRef, useEffect } from "react";
import { NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import {
  VideoIcon,
  CornerDownLeftIcon,
  AlertCircleIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const YOUTUBE_REGEX =
  /^(https?:\/\/)?(www\.)?(youtube\.com\/(watch\?v=|embed\/|shorts\/)|youtu\.be\/|music\.youtube\.com\/watch\?v=)/;

function isYouTubeUrl(url: string): boolean {
  return YOUTUBE_REGEX.test(url.trim());
}

export function VideoPasteNode({ editor, getPos }: NodeViewProps) {
  const [showInput, setShowInput] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showInput) {
      const t = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(t);
    }
  }, [showInput]);

  const handleSubmit = () => {
    const trimmed = url.trim();
    if (!trimmed) return;

    if (!isYouTubeUrl(trimmed)) {
      setError("Please enter a valid YouTube URL");
      return;
    }

    const pos = getPos();
    if (typeof pos === "number") {
      editor
        .chain()
        .focus()
        .deleteRange({ from: pos, to: pos + 1 })
        .setYoutubeVideo({ src: trimmed })
        .run();
    }
  };

  return (
    <NodeViewWrapper data-video-paste="">
      <div
        className={`video-paste-zone ${error ? "has-error" : ""}`}
        onClick={() => {
          if (!showInput) setShowInput(true);
        }}
      >
        {!showInput ? (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <VideoIcon className="size-8" />
            <p className="text-sm">Click to add a YouTube video</p>
          </div>
        ) : (
          <div className="flex w-full flex-col gap-2">
            <div className="flex items-center gap-1">
              <input
                ref={inputRef}
                type="url"
                placeholder="Paste a YouTube link..."
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  setError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                className="h-9 flex-1 rounded-md border border-border bg-background px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSubmit();
                }}
                title="Embed video"
              >
                <CornerDownLeftIcon className="size-4" />
              </Button>
            </div>
            {error && (
              <div className="flex items-center gap-1.5 text-destructive">
                <AlertCircleIcon className="size-3.5" />
                <p className="text-xs">{error}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}
