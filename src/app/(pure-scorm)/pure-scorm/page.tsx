import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { courses, enrollments } from "@/db/schema";
import { formatLocationLabel } from "@/lib/scorm/location";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const DEMO_USER_ID = "demo-user";

function statusLabel(status: string): string {
  switch (status) {
    case "not attempted":
      return "Not started";
    case "incomplete":
      return "In progress";
    case "completed":
    case "passed":
      return "Completed";
    case "failed":
      return "Failed";
    default:
      return status;
  }
}

function formatDate(date: Date | null): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export default async function PureScormCourseListPage() {
  const allCourses = await db.select().from(courses).orderBy(courses.title);

  const enrollmentsList = await db
    .select({
      courseId: enrollments.courseId,
      status: enrollments.status,
      location: enrollments.location,
      lastAccessed: enrollments.lastAccessed,
      completedAt: enrollments.completedAt,
    })
    .from(enrollments)
    .where(eq(enrollments.userId, DEMO_USER_ID));

  const enrollmentByCourse = new Map(
    enrollmentsList.map((e) => [
      e.courseId,
      {
        status: e.status,
        location: e.location,
        lastAccessed: e.lastAccessed,
        completedAt: e.completedAt,
      },
    ])
  );

  const hasProgress = (enrollment: {
    status: string;
    location: string | null;
  } | undefined) => {
    if (!enrollment) return false;
    return (
      enrollment.status !== "not attempted" || enrollment.location != null
    );
  };

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border px-6 py-4">
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href="/"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            ← Home
          </Link>
          <h1 className="text-xl font-semibold text-foreground">
            Pure SCORM courses
          </h1>
        </div>
      </header>
      <main className="flex-1 px-6 py-8">
        <p className="mb-6 text-sm text-muted-foreground">
          Launch a course to play and track progress. Your progress is saved
          automatically. Use <strong>Open</strong> to start from the beginning
          or <strong>Continue</strong> to resume where you left off.
        </p>

        <ul className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {allCourses.map((course) => {
            const enrollment = enrollmentByCourse.get(course.id);
            const status = enrollment?.status ?? "not attempted";
            const stepLabel = formatLocationLabel(enrollment?.location ?? null);
            return (
              <li key={course.id}>
                <Link href={`/pure-scorm/player/${course.id}`}>
                  <Card className="h-full transition-colors hover:bg-muted/50">
                    <CardHeader className="flex flex-row items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <CardTitle className="truncate">
                          {course.title}
                        </CardTitle>
                        <CardDescription className="mt-1 line-clamp-2">
                          {course.description ?? "SCORM course"}
                        </CardDescription>
                      </div>
                      <span
                        className="shrink-0 rounded-md border border-border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground"
                        title={`SCORM ${course.scormVersion}`}
                      >
                        {course.scormVersion}
                      </span>
                    </CardHeader>
                    <CardContent>
                      <span className="text-sm text-muted-foreground">
                        {statusLabel(status)}
                        {stepLabel && (
                          <span className="text-muted-foreground/80">
                            {" · "}
                            {stepLabel}
                          </span>
                        )}
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              </li>
            );
          })}
        </ul>

        {allCourses.length > 0 && (
          <section>
            <h2 className="mb-4 text-lg font-semibold text-foreground">
              Course progress
            </h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Course</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Step</TableHead>
                  <TableHead>Last accessed</TableHead>
                  <TableHead>Completed</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allCourses.map((course) => {
                  const enrollment = enrollmentByCourse.get(course.id);
                  const status = enrollment?.status ?? "not attempted";
                  const stepLabel = formatLocationLabel(
                    enrollment?.location ?? null
                  );
                  const canContinue = hasProgress(enrollment);
                  return (
                    <TableRow key={course.id}>
                      <TableCell className="font-medium">
                        {course.title}
                      </TableCell>
                      <TableCell>{statusLabel(status)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {stepLabel ?? "—"}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(enrollment?.lastAccessed ?? null)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(enrollment?.completedAt ?? null)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="sm" asChild>
                            <Link
                              href={`/pure-scorm/player/${course.id}?start=fresh`}
                            >
                              Open
                            </Link>
                          </Button>
                          {canContinue ? (
                            <Button variant="default" size="sm" asChild>
                              <Link href={`/pure-scorm/player/${course.id}`}>
                                Continue
                              </Link>
                            </Button>
                          ) : (
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled
                              title="Start the course first to continue"
                            >
                              Continue
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </section>
        )}

        {allCourses.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No courses yet. Run the seed script to add sample courses.
          </p>
        )}
      </main>
    </div>
  );
}
