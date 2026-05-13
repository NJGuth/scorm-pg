"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import {
  ImageIcon,
  VideoIcon,
  AudioLinesIcon,
  FileTextIcon,
  Trash2Icon,
  Loader2Icon,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UploadDropzone } from "@/lib/uploadthing-components";
import { listMediaFiles, deleteMediaFile, type MediaFile } from "./actions";

const TYPE_TABS = [
  { value: "all", label: "All", icon: null },
  { value: "image", label: "Images", icon: ImageIcon },
  { value: "video", label: "Videos", icon: VideoIcon },
  { value: "audio", label: "Audio", icon: AudioLinesIcon },
  { value: "pdf", label: "PDFs", icon: FileTextIcon },
] as const;

function FileCard({
  file,
  onDelete,
}: {
  file: MediaFile;
  onDelete: (key: string) => void;
}) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    await deleteMediaFile(file.key);
    onDelete(file.key);
  };

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-colors hover:border-primary/50">
      {/* Preview area */}
      <div className="relative flex h-40 items-center justify-center bg-muted/50">
        {file.type === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={file.url}
            alt={file.name}
            className="size-full object-cover"
          />
        ) : file.type === "video" ? (
          <VideoIcon className="size-10 text-muted-foreground" />
        ) : file.type === "audio" ? (
          <AudioLinesIcon className="size-10 text-muted-foreground" />
        ) : file.type === "pdf" ? (
          <FileTextIcon className="size-10 text-muted-foreground" />
        ) : (
          <FileTextIcon className="size-10 text-muted-foreground" />
        )}

        {/* Delete button */}
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="absolute top-2 right-2 size-7 opacity-0 transition-opacity group-hover:opacity-100"
          onClick={handleDelete}
          disabled={deleting}
          title="Delete file"
        >
          {deleting ? (
            <Loader2Icon className="size-3.5 animate-spin" />
          ) : (
            <Trash2Icon className="size-3.5" />
          )}
        </Button>
      </div>

      {/* File info */}
      <div className="flex items-center gap-2 px-3 py-2">
        <span className="min-w-0 flex-1 truncate text-sm">{file.name}</span>
        <Badge variant="secondary" className="shrink-0 text-xs capitalize">
          {file.type}
        </Badge>
      </div>
    </div>
  );
}

export default function MediaPage() {
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [loading, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState("all");

  const refresh = useCallback(() => {
    startTransition(async () => {
      const data = await listMediaFiles();
      setFiles(data);
    });
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const filteredFiles =
    activeTab === "all"
      ? files
      : files.filter((f) => f.type === activeTab);

  const handleDelete = (key: string) => {
    setFiles((prev) => prev.filter((f) => f.key !== key));
  };

  return (
    <div className="flex w-full min-h-dvh flex-col gap-6 px-10 py-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Media Library</h1>
        <p className="mt-1 text-muted-foreground">
          Upload and manage your media assets.
        </p>
      </div>

      {/* Upload section */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-muted-foreground">
            Images
          </span>
          <UploadDropzone
            endpoint="imageUploader"
            onClientUploadComplete={() => refresh()}
            onUploadError={(err) => console.error("Image upload error:", err)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-muted-foreground">
            Videos
          </span>
          <UploadDropzone
            endpoint="videoUploader"
            onClientUploadComplete={() => refresh()}
            onUploadError={(err) => console.error("Video upload error:", err)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-muted-foreground">
            Audio
          </span>
          <UploadDropzone
            endpoint="audioUploader"
            onClientUploadComplete={() => refresh()}
            onUploadError={(err) => console.error("Audio upload error:", err)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-muted-foreground">
            PDFs
          </span>
          <UploadDropzone
            endpoint="pdfUploader"
            onClientUploadComplete={() => refresh()}
            onUploadError={(err) => console.error("PDF upload error:", err)}
          />
        </div>
      </div>

      {/* Files listing */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="flex items-center justify-between">
          <TabsList>
            {TYPE_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.icon && <tab.icon className="mr-1.5 size-4" />}
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <span className="text-sm text-muted-foreground">
            {loading
              ? "Loading..."
              : `${filteredFiles.length} file${filteredFiles.length !== 1 ? "s" : ""}`}
          </span>
        </div>

        {TYPE_TABS.map((tab) => (
          <TabsContent key={tab.value} value={tab.value}>
            {filteredFiles.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <ImageIcon className="mb-3 size-10" />
                <p className="text-sm">
                  {loading ? "Loading files..." : "No files yet. Upload some above."}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {filteredFiles.map((file) => (
                  <FileCard
                    key={file.key}
                    file={file}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
