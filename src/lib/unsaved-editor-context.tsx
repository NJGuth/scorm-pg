"use client";

import {
  createContext,
  useRef,
  useState,
  useContext,
  type ReactNode,
} from "react";

type UnsavedEditorContextValue = {
  isDirty: boolean;
  setDirty: (dirty: boolean) => void;
  requestSaveRef: React.MutableRefObject<(() => Promise<void>) | null>;
};

const UnsavedEditorContext = createContext<UnsavedEditorContextValue | null>(
  null
);

export function UnsavedEditorProvider({ children }: { children: ReactNode }) {
  const [isDirty, setDirty] = useState(false);
  const requestSaveRef = useRef<(() => Promise<void>) | null>(null);
  return (
    <UnsavedEditorContext.Provider
      value={{ isDirty, setDirty, requestSaveRef }}
    >
      {children}
    </UnsavedEditorContext.Provider>
  );
}

export function useUnsavedEditor() {
  return useContext(UnsavedEditorContext);
}
