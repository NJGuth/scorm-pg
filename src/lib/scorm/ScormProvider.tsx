"use client";

import { Scorm12API, Scorm2004API } from "scorm-again";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

declare global {
  interface Window {
    API?: InstanceType<typeof Scorm12API>;
    API_1484_11?: InstanceType<typeof Scorm2004API>;
  }
}

type ScormAPI = InstanceType<typeof Scorm12API> | InstanceType<typeof Scorm2004API>;

const ScormContext = createContext<ScormAPI | null>(null);

export function useScorm() {
  return useContext(ScormContext);
}

type ScormProviderProps = {
  courseId: string;
  scormVersion: "1.2" | "2004";
  initialCmi: Record<string, unknown> | null;
  children: ReactNode;
};

export function ScormProvider({
  courseId,
  scormVersion,
  initialCmi,
  children,
}: ScormProviderProps) {
  const apiRef = useRef<ScormAPI | null>(null);
  const [ready, setReady] = useState(false);
  const [api, setApi] = useState<ScormAPI | null>(null);

  useEffect(() => {
    const lmsCommitUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/api/scorm/${courseId}`
        : "";

    const settings = {
      autocommit: true,
      autocommitSeconds: 30,
      lmsCommitUrl,
      dataCommitFormat: "json" as const,
    };

    if (scormVersion === "1.2") {
      const apiInstance = new Scorm12API(settings);
      if (initialCmi && Object.keys(initialCmi).length > 0) {
        apiInstance.loadFromJSON(initialCmi as Record<string, string>);
      }
      window.API = apiInstance;
      apiRef.current = apiInstance;
      setApi(apiInstance);
    } else {
      const apiInstance = new Scorm2004API(settings);
      if (initialCmi && Object.keys(initialCmi).length > 0) {
        apiInstance.loadFromJSON(initialCmi as Record<string, string>);
      }
      window.API_1484_11 = apiInstance;
      apiRef.current = apiInstance;
      setApi(apiInstance);
    }
    setReady(true);

    return () => {
      if (scormVersion === "1.2") {
        if (window.API === apiRef.current) {
          window.API = undefined;
        }
      } else {
        if (window.API_1484_11 === apiRef.current) {
          window.API_1484_11 = undefined;
        }
      }
      apiRef.current = null;
      setApi(null);
      setReady(false);
    };
  }, [courseId, scormVersion, initialCmi]);

  return (
    <ScormContext.Provider value={api}>
      {ready ? children : (
        <div className="flex flex-1 items-center justify-center bg-muted/30">
          <p className="text-sm text-muted-foreground">Initializing SCORM…</p>
        </div>
      )}
    </ScormContext.Provider>
  );
}
