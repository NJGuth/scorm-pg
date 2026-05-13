"use client";

import { useState } from "react";

type ScormPlayerProps = {
  packagePath: string;
  entryPoint: string;
};

export function ScormPlayer({ packagePath, entryPoint }: ScormPlayerProps) {
  const [loading, setLoading] = useState(true);

  const src = `${packagePath}/${entryPoint}`;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {loading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-muted/50">
          <p className="text-sm text-muted-foreground">Loading content…</p>
        </div>
      )}
      <iframe
        title="SCORM content"
        src={src}
        className="h-full min-h-0 w-full flex-1 border-0"
        onLoad={() => setLoading(false)}
      />
    </div>
  );
}
