"use client";

import { useRef, useState, useMemo, useCallback, useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import { Button } from "@/components/ui/button";
import {
  BoldIcon,
  ItalicIcon,
  StrikethroughIcon,
  CodeIcon,
  LinkIcon,
  ExternalLinkIcon,
  Trash2Icon,
  CornerDownLeftIcon,
} from "lucide-react";
import Placeholder from "@tiptap/extension-placeholder";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import { CustomImage } from "@/lib/tiptap/image-node";
import { ImageNode } from "./ImageNode";
import { ImageUploadExtension } from "@/lib/tiptap/image-upload";
import { ImageUploadNode } from "./ImageUploadNode";
import { CustomYoutube } from "@/lib/tiptap/youtube-node";
import { YouTubeNode } from "./YouTubeNode";
import { VideoPasteExtension } from "@/lib/tiptap/video-paste";
import { VideoPasteNode } from "./VideoPasteNode";
import { SlashCommandExtension } from "@/lib/tiptap/slash-command";
import type { SlashCommandProps } from "@/lib/tiptap/slash-command";
import { SlashCommandDropdown } from "./SlashCommandDropdown";

function LinkEditor({
  initialUrl,
  onSubmit,
  onRemove,
  onOpenExternal,
}: {
  initialUrl: string;
  onSubmit: (url: string) => void;
  onRemove: () => void;
  onOpenExternal: () => void;
}) {
  const [url, setUrl] = useState(initialUrl);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Small delay so the bubble menu has time to position
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, []);

  const handleSubmit = () => {
    const trimmed = url.trim();
    if (trimmed) {
      onSubmit(trimmed);
    }
  };

  return (
    <div className="flex items-center gap-1">
      <input
        ref={inputRef}
        type="url"
        placeholder="Paste a link..."
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            handleSubmit();
          }
        }}
        className="h-8 w-48 bg-transparent px-2 text-sm placeholder:text-muted-foreground focus:outline-none"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8"
        onClick={handleSubmit}
        title="Apply link"
      >
        <CornerDownLeftIcon className="size-4" />
      </Button>
      {initialUrl && (
        <>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={onOpenExternal}
            title="Open link"
          >
            <ExternalLinkIcon className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 text-destructive hover:text-destructive"
            onClick={onRemove}
            title="Remove link"
          >
            <Trash2Icon className="size-4" />
          </Button>
        </>
      )}
    </div>
  );
}

type MinimalEditorProps = {
  initialContent?: unknown;
  onUpdate?: (json: unknown) => void;
};

export function MinimalEditor({ initialContent, onUpdate }: MinimalEditorProps = {}) {
  const [slashProps, setSlashProps] = useState<SlashCommandProps | null>(null);
  const [showLinkEditor, setShowLinkEditor] = useState(false);
  const slashCallbackRef = useRef<(p: SlashCommandProps | null) => void>(
    () => {}
  );
  slashCallbackRef.current = setSlashProps;

  const extensions = useMemo(
    () => [
      StarterKit,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "text-primary underline underline-offset-4 cursor-pointer",
        },
      }),
      Placeholder.configure({ placeholder: "Type / for commands…" }),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      CustomImage.configure({
        component: ImageNode as any,
      }),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ImageUploadExtension.configure({
        component: ImageUploadNode as any,
      }),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      CustomYoutube.configure({
        component: YouTubeNode as any,
      } as any),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      VideoPasteExtension.configure({
        component: VideoPasteNode as any,
      }),
      TaskList,
      TaskItem,
      SlashCommandExtension.configure({
        getOnPropsChange: () => slashCallbackRef,
      }),
    ],
    []
  );

  const editor = useEditor({
    extensions,
    content: initialContent ? (initialContent as object) : undefined,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      onUpdate?.(editor.getJSON());
    },
    editorProps: {
      attributes: {
        class:
          "tiptap-editor typography max-w-none min-h-[300px] focus:outline-none",
      },
    },
  });

  const handleLinkSubmit = useCallback(
    (url: string) => {
      if (!editor) return;
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: url })
        .setMeta("preventAutolink", true)
        .run();

      // Move cursor to end of the link so new typing doesn't extend it
      const { to } = editor.state.selection;
      editor.chain().setTextSelection(to).unsetMark("link").run();

      setShowLinkEditor(false);
    },
    [editor]
  );

  const handleLinkRemove = useCallback(() => {
    if (!editor) return;
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setShowLinkEditor(false);
  }, [editor]);

  const handleOpenExternal = useCallback(() => {
    if (!editor) return;
    const href = editor.getAttributes("link").href;
    if (href) window.open(href, "_blank", "noopener,noreferrer");
  }, [editor]);

  if (!editor) {
    return null;
  }

  const currentLinkUrl = editor.getAttributes("link").href ?? "";

  return (
    <>
      <EditorContent editor={editor} />
      <BubbleMenu
        editor={editor}
        className="flex items-center gap-0.5 rounded-md border border-border bg-popover p-0.5 shadow-sm"
        shouldShow={({ editor, state }) => {
          const { from, to, empty } = state.selection;
          if (empty) return false;
          if (editor.isActive("image")) return false;
          if (editor.isActive("imageUpload")) return false;
          if (editor.isActive("youtube")) return false;
          if (editor.isActive("videoPaste")) return false;
          // Only show for text selections
          const isTextSelection = state.selection.constructor.name === "TextSelection";
          return isTextSelection && from !== to;
        }}
      >
        {showLinkEditor ? (
          <LinkEditor
            initialUrl={currentLinkUrl}
            onSubmit={handleLinkSubmit}
            onRemove={handleLinkRemove}
            onOpenExternal={handleOpenExternal}
          />
        ) : (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 data-[active=true]:bg-accent"
              onClick={() => editor.chain().focus().toggleBold().run()}
              data-active={editor.isActive("bold")}
            >
              <BoldIcon className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 data-[active=true]:bg-accent"
              onClick={() => editor.chain().focus().toggleItalic().run()}
              data-active={editor.isActive("italic")}
            >
              <ItalicIcon className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 data-[active=true]:bg-accent"
              onClick={() => editor.chain().focus().toggleStrike().run()}
              data-active={editor.isActive("strike")}
            >
              <StrikethroughIcon className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 data-[active=true]:bg-accent"
              onClick={() => editor.chain().focus().toggleCode().run()}
              data-active={editor.isActive("code")}
            >
              <CodeIcon className="size-4" />
            </Button>
            <div className="mx-0.5 h-5 w-px bg-border" />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 data-[active=true]:bg-accent"
              onClick={() => setShowLinkEditor(true)}
              data-active={editor.isActive("link")}
            >
              <LinkIcon className="size-4" />
            </Button>
          </>
        )}
      </BubbleMenu>
      <SlashCommandDropdown props={slashProps} />
    </>
  );
}
