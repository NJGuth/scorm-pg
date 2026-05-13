import { Extension } from "@tiptap/core";
import { PluginKey } from "@tiptap/pm/state";
import Suggestion from "@tiptap/suggestion";
import type { Editor, Range } from "@tiptap/core";

export const slashPluginKey = new PluginKey("slashCommand");

export type SlashCommandItem = {
  title: string;
  group?: string;
  execute: (editor: Editor, range: Range) => void;
};

const defaultSlashItems: SlashCommandItem[] = [
  {
    title: "Text",
    group: "Basic",
    execute: (editor, range) =>
      editor.chain().focus().deleteRange(range).setParagraph().run(),
  },
  {
    title: "Heading 1",
    group: "Basic",
    execute: (editor, range) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .toggleHeading({ level: 1 })
        .run(),
  },
  {
    title: "Heading 2",
    group: "Basic",
    execute: (editor, range) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .toggleHeading({ level: 2 })
        .run(),
  },
  {
    title: "Heading 3",
    group: "Basic",
    execute: (editor, range) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .toggleHeading({ level: 3 })
        .run(),
  },
  {
    title: "Bullet list",
    group: "Lists",
    execute: (editor, range) =>
      editor.chain().focus().deleteRange(range).toggleBulletList().run(),
  },
  {
    title: "Numbered list",
    group: "Lists",
    execute: (editor, range) =>
      editor.chain().focus().deleteRange(range).toggleOrderedList().run(),
  },
  {
    title: "Quote",
    group: "Basic",
    execute: (editor, range) =>
      editor.chain().focus().deleteRange(range).toggleBlockquote().run(),
  },
  {
    title: "Code block",
    group: "Basic",
    execute: (editor, range) =>
      editor.chain().focus().deleteRange(range).toggleCodeBlock().run(),
  },
  {
    title: "Task list",
    group: "Lists",
    execute: (editor, range) =>
      editor.chain().focus().deleteRange(range).toggleTaskList().run(),
  },
  {
    title: "Image",
    group: "Media",
    execute: (editor, range) =>
      editor.chain().focus().deleteRange(range).setImageUploadNode().run(),
  },
  {
    title: "Video",
    group: "Media",
    execute: (editor, range) =>
      editor.chain().focus().deleteRange(range).setVideoPasteNode().run(),
  },
  {
    title: "Separator",
    group: "Basic",
    execute: (editor, range) =>
      editor.chain().focus().deleteRange(range).setHorizontalRule().run(),
  },
];

export type SlashCommandOptions = {
  getOnPropsChange?: () => { current?: ((props: SlashCommandProps | null) => void) | null };
  items?: (props: { query: string; editor: Editor }) => SlashCommandItem[] | Promise<SlashCommandItem[]>;
};

export type SlashCommandProps = {
  editor: Editor;
  range: Range;
  query: string;
  items: SlashCommandItem[];
  selectedIndex: number;
  command: (item: SlashCommandItem) => void;
  clientRect: (() => DOMRect | null) | null;
};

export const SlashCommandExtension = Extension.create<SlashCommandOptions>({
  name: "slashCommand",

  addOptions() {
    return {
      getOnPropsChange: undefined,
      items: () => defaultSlashItems,
    };
  },

  addProseMirrorPlugins() {
    const editor = this.editor;
    const options = this.options;
    const getItems = options.items ?? (() => defaultSlashItems);
    let selectedIndex = 0;
    const storage = editor.extensionStorage as unknown as Record<string, { current?: SlashCommandProps | null }>;
    const extensionStorage = (storage.slashCommand = storage.slashCommand ?? {});

    return [
      Suggestion<SlashCommandItem, SlashCommandItem>({
        pluginKey: slashPluginKey,
        editor,
        char: "/",
        allowSpaces: false,
        startOfLine: true,
        items: async ({ query, editor: ed }) => {
          const list = await getItems({ query, editor: ed });
          return query
            ? list.filter(
                (item) =>
                  item.title.toLowerCase().includes(query.toLowerCase())
              )
            : list;
        },
        command: ({ editor: ed, range, props }) => {
          props.execute(ed, range);
        },
        render: () => {
          const notify = (props: SlashCommandProps | null) => {
            options.getOnPropsChange?.()?.current?.(props);
          };
          return {
            onStart: (props) => {
              selectedIndex = 0;
              const out: SlashCommandProps = {
                ...props,
                selectedIndex,
                command: (item) => props.command(item),
                clientRect: props.clientRect ?? null,
              };
              Object.assign(extensionStorage, { current: out });
              notify(out);
            },
            onUpdate: (props) => {
              const out: SlashCommandProps = {
                ...props,
                selectedIndex: Math.min(selectedIndex, Math.max(0, props.items.length - 1)),
                command: (item) => props.command(item),
                clientRect: props.clientRect ?? null,
              };
              Object.assign(extensionStorage, { current: out });
              notify(out);
            },
            onExit: () => {
              Object.assign(extensionStorage, { current: null });
              notify(null);
            },
            onKeyDown: ({ event }) => {
              const current = extensionStorage.current as SlashCommandProps | undefined;
              if (!current?.items.length) return false;
              if (event.key === "ArrowDown") {
                selectedIndex = Math.min(selectedIndex + 1, current.items.length - 1);
                const next = { ...current, selectedIndex };
                Object.assign(extensionStorage, { current: next });
                notify(next);
                return true;
              }
              if (event.key === "ArrowUp") {
                selectedIndex = Math.max(selectedIndex - 1, 0);
                const next = { ...current, selectedIndex };
                Object.assign(extensionStorage, { current: next });
                notify(next);
                return true;
              }
              if (event.key === "Enter") {
                event.preventDefault();
                current.command(current.items[selectedIndex]);
                return true;
              }
              return false;
            },
          };
        },
      }),
    ];
  },
});
