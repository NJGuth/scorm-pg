import Link from "next/link";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { lessons } from "@/db/schema";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CreateCourseForm } from "./CreateCourseForm";

export default async function HybridHomePage() {
  const allLessons = await db
    .select()
    .from(lessons)
    .orderBy(asc(lessons.order), asc(lessons.createdAt));

  return (
    <div className="mx-auto max-w-4xl flex flex-col gap-8">
      <header className="flex flex-wrap items-center gap-4 border-b border-border pb-6">
        <Link
          href="/"
          className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          ← Home
        </Link>
        <h1 className="text-2xl font-semibold text-foreground">
          Hybrid courses
        </h1>
      </header>

      <section>
        <h2 className="mb-3 text-lg font-medium text-foreground">
          Create course
        </h2>
        <CreateCourseForm />
      </section>

      <section>
        <h2 className="mb-4 text-lg font-medium text-foreground">
          Your courses
        </h2>
        {allLessons.length > 0 ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {allLessons.map((lesson) => (
              <li key={lesson.id}>
                <Card className="h-full transition-colors hover:bg-muted/50">
                  <Link href={`/hybrid/lesson/${lesson.id}/edit`}>
                    <CardHeader>
                      <CardTitle className="truncate">
                        {lesson.title}
                      </CardTitle>
                      <CardDescription>
                        {lesson.content
                          ? "Has content"
                          : "No content yet — click to edit"}
                      </CardDescription>
                    </CardHeader>
                  </Link>
                  <CardContent className="flex gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/hybrid/lesson/${lesson.id}/view`}>
                        View
                      </Link>
                    </Button>
                    <Button variant="default" size="sm" asChild>
                      <Link href={`/hybrid/lesson/${lesson.id}/edit`}>
                        Edit
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            No courses yet. Create one above to get started.
          </p>
        )}
      </section>
    </div>
  );
}
