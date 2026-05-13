"use client";

import { BubbleMenu } from "@tiptap/react/menus";
import type { Editor } from "@tiptap/core";
import { Button } from "@/components/ui/button";
import {
  BoldIcon,
  ItalicIcon,
  LinkIcon,
} from "lucide-react";

type BubbleMenuToolbarProps = {
  editor: Editor;
};

export function BubbleMenuToolbar({ editor }: BubbleMenuToolbarProps) {
  const setLink = () => {
    const url = window.prompt("URL");
    if (url != null && url !== "") {
      editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    }
  };

  return (
    <BubbleMenu
      editor={editor}
      className="flex gap-0.5 rounded-md border border-border bg-popover p-0.5 shadow-sm"
    >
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
        onClick={setLink}
        data-active={editor.isActive("link")}
      >
        <LinkIcon className="size-4" />
      </Button>
    </BubbleMenu>
  );
}
