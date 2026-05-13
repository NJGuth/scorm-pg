"use client";

import { NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import { Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Convert a raw YouTube URL to an embed URL.
 * Handles youtube.com/watch, youtu.be, youtube.com/shorts, and already-embedded URLs.
 */
function toEmbedUrl(url: string): string {
  if (!url) return "";
  // Already an embed URL
  if (url.includes("/embed/")) return url;

  let videoId: string | null = null;

  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) {
      videoId = parsed.pathname.slice(1);
    } else if (parsed.pathname.includes("/shorts/")) {
      videoId = parsed.pathname.split("/shorts/")[1];
    } else {
      videoId = parsed.searchParams.get("v");
    }
  } catch {
    return url;
  }

  if (!videoId) return url;
  return `https://www.youtube.com/embed/${videoId}`;
}

export function YouTubeNode({ node, editor, selected, getPos }: NodeViewProps) {
  const { src } = node.attrs;
  const embedUrl = toEmbedUrl(src);

  const handleDelete = () => {
    const pos = getPos();
    if (typeof pos === "number") {
      editor.chain().focus().deleteRange({ from: pos, to: pos + 1 }).run();
    }
  };

  return (
    <NodeViewWrapper className="relative group">
      <div className={`tiptap-youtube ${selected ? "selected" : ""}`}>
        <iframe
          src={embedUrl}
          allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        />
      </div>
      <Button
        type="button"
        variant="secondary"
        size="icon"
        className="absolute top-2 right-2 size-8 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm z-10"
        onClick={handleDelete}
        title="Remove video"
      >
        <Trash2Icon className="size-4" />
      </Button>
    </NodeViewWrapper>
  );
}
