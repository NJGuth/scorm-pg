"use client";

import { createPortal } from "react-dom";
import type { SlashCommandProps } from "@/lib/tiptap/slash-command";
import { cn } from "@/lib/utils";

type SlashCommandDropdownProps = {
  props: SlashCommandProps | null;
};

export function SlashCommandDropdown({ props }: SlashCommandDropdownProps) {
  if (!props?.items?.length) return null;

  const rect = props.clientRect?.() ?? null;

  const list = (
    <div
      role="listbox"
      className="z-50 min-w-48 overflow-hidden rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md"
      style={
        rect
          ? {
              position: "fixed",
              left: rect.left,
              top: rect.bottom + 4,
            }
          : undefined
      }
    >
      {props.items.map((item, i) => (
        <button
          key={`${item.title}-${i}`}
          type="button"
          role="option"
          aria-selected={i === props.selectedIndex}
          className={cn(
            "flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm outline-none",
            i === props.selectedIndex
              ? "bg-accent text-accent-foreground"
              : "hover:bg-accent/50"
          )}
          onMouseDown={(e) => {
            e.preventDefault();
            props.command(item);
          }}
        >
          {item.title}
        </button>
      ))}
    </div>
  );

  return createPortal(list, document.body);
}
