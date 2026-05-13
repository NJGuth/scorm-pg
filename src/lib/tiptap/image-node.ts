import Image from "@tiptap/extension-image";
import { ReactNodeViewRenderer } from "@tiptap/react";
import type { ComponentType } from "react";

export type CustomImageOptions = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: ComponentType<any>;
};

/**
 * Extends the default Image extension with a React node view
 * so we can overlay custom UI (delete button, selection state, etc.)
 */
export const CustomImage = Image.extend<CustomImageOptions>({
  addOptions() {
    return {
      ...this.parent?.(),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      component: (() => null) as ComponentType<any>,
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(this.options.component);
  },
});
