import { createUploadthing, type FileRouter } from "uploadthing/next";

const f = createUploadthing();

export const uploadRouter = {
  imageUploader: f({
    image: {
      maxFileSize: "8MB",
      maxFileCount: 4,
    },
  })
    .middleware(() => {
      return {};
    })
    .onUploadComplete(({ file }) => {
      console.log("Image upload complete:", file.name, file.ufsUrl);
      return { url: file.ufsUrl };
    }),

  videoUploader: f({
    video: {
      maxFileSize: "512MB",
      maxFileCount: 1,
    },
  })
    .middleware(() => {
      return {};
    })
    .onUploadComplete(({ file }) => {
      console.log("Video upload complete:", file.name, file.ufsUrl);
      return { url: file.ufsUrl };
    }),

  audioUploader: f({
    audio: {
      maxFileSize: "64MB",
      maxFileCount: 1,
    },
  })
    .middleware(() => {
      return {};
    })
    .onUploadComplete(({ file }) => {
      console.log("Audio upload complete:", file.name, file.ufsUrl);
      return { url: file.ufsUrl };
    }),

  pdfUploader: f({
    pdf: {
      maxFileSize: "16MB",
      maxFileCount: 1,
    },
  })
    .middleware(() => {
      return {};
    })
    .onUploadComplete(({ file }) => {
      console.log("PDF upload complete:", file.name, file.ufsUrl);
      return { url: file.ufsUrl };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof uploadRouter;
