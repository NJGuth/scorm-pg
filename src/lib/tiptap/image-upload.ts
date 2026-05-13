import { Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import type { ComponentType } from "react";

export type ImageUploadOptions = {
  /** The React component used to render the upload UI */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: ComponentType<any>;
};

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    imageUpload: {
      setImageUploadNode: () => ReturnType;
    };
  }
}

export const ImageUploadExtension = Node.create<ImageUploadOptions>({
  name: "imageUpload",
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
    return [{ tag: "div[data-image-upload]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-image-upload": "" })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(this.options.component);
  },

  addCommands() {
    return {
      setImageUploadNode:
        () =>
        ({ commands }) =>
          commands.insertContent({ type: this.name }),
    };
  },
});
