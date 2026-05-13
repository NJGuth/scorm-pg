import Youtube, { type YoutubeOptions } from "@tiptap/extension-youtube";
import { ReactNodeViewRenderer } from "@tiptap/react";
import type { ComponentType } from "react";

export type CustomYoutubeOptions = YoutubeOptions & {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: ComponentType<any>;
};

/**
 * Extends the default YouTube extension with a React node view
 * so we can overlay custom UI (delete button, selection state, etc.)
 */
export const CustomYoutube = Youtube.extend<CustomYoutubeOptions>({
  addOptions() {
    return {
      ...this.parent?.(),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      component: (() => null) as ComponentType<any>,
    } as CustomYoutubeOptions;
  },

  addNodeView() {
    return ReactNodeViewRenderer(this.options.component);
  },
});
