import { redirect } from "next/navigation";
import { getChapters, createChapter } from "./actions";

export default async function EditorPage() {
  const chapters = await getChapters();

  if (chapters.length > 0) {
    redirect(`/editor/${chapters[0].id}`);
  }

  return <EditorEmptyState />;
}

async function EditorEmptyState() {
  async function handleCreate() {
    "use server";
    const id = await createChapter();
    redirect(`/editor/${id}`);
  }

  return (
    <div className="flex min-h-dvh w-full flex-col items-center justify-center gap-4">
      <div className="text-center">
        <h2 className="text-xl font-semibold">No chapters yet</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Create your first chapter to start writing.
        </p>
      </div>
      <form action={handleCreate}>
        <button
          type="submit"
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Create first chapter
        </button>
      </form>
    </div>
  );
}
