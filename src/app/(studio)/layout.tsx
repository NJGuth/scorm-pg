"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ImageIcon, HomeIcon } from "lucide-react";
import { ChapterList } from "@/components/ChapterList";

export default function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isEditor = pathname.startsWith("/editor");

  return (
    <div className="flex min-h-dvh w-full">
      <main className="flex-1">{children}</main>
      <aside className="flex w-64 shrink-0 flex-col border-l bg-sidebar">
        <div className="flex items-center gap-2 px-4 py-3">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-semibold text-sidebar-foreground"
          >
            <HomeIcon className="size-4" />
            <span>Studio</span>
          </Link>
        </div>
        <div className="h-px bg-border" />
        <nav className="flex flex-col gap-1 p-2">
          <span className="px-2 py-1.5 text-xs font-medium text-sidebar-foreground/70">
            Workspace
          </span>
          <Link
            href="/media"
            className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors ${
              pathname === "/media"
                ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            }`}
          >
            <ImageIcon className="size-4" />
            <span>Media</span>
          </Link>
        </nav>
        <div className="mx-2 h-px bg-border" />
        <div className="flex-1 overflow-y-auto p-2">
          <ChapterList />
        </div>
      </aside>
    </div>
  );
}
