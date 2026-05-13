import { Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import type { ComponentType } from "react";

export type VideoPasteOptions = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: ComponentType<any>;
};

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    videoPaste: {
      setVideoPasteNode: () => ReturnType;
    };
  }
}

export const VideoPasteExtension = Node.create<VideoPasteOptions>({
  name: "videoPaste",
  group: "block",
  atom: true,
  draggable: true,

  addOptions() {
    return {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      component: (() => null) as ComponentType<any>,
    };
  },

  parseHTML() {
    return [{ tag: "div[data-video-paste]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-video-paste": "" })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(this.options.component);
  },

  addCommands() {
    return {
      setVideoPasteNode:
        () =>
        ({ commands }) =>
          commands.insertContent({ type: this.name }),
    };
  },
});
