import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background font-sans">
      <main className="flex w-full max-w-3xl flex-col items-center gap-12 px-6 py-16">
        <div className="flex flex-col items-center gap-4 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            SCORM POC
          </h1>
          <p className="max-w-md text-base/7 text-muted-foreground">
            Proof-of-concept for hosting and tracking SCORM content without a
            third-party LMS.
          </p>
        </div>
        <div className="grid w-full gap-6 sm:grid-cols-3">
          <Link href="/pure-scorm" className="block">
            <Card className="h-full transition-colors hover:bg-muted/50">
              <CardHeader>
                <CardTitle>Pure SCORM</CardTitle>
                <CardDescription>
                  Full course experience: SCORM package runs entirely in the
                  player. Host, play, and track progress in our own database.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <span className="text-sm font-medium text-primary">
                  Launch courses →
                </span>
              </CardContent>
            </Card>
          </Link>
          <Link href="/hybrid" className="block">
            <Card className="h-full transition-colors hover:bg-muted/50">
              <CardHeader>
                <CardTitle>Hybrid</CardTitle>
                <CardDescription>
                  Native content (TipTap) with SCORM embedded for simulations
                  and branching. Create courses and edit with the rich text
                  editor.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <span className="text-sm font-medium text-primary">
                  Create courses →
                </span>
              </CardContent>
            </Card>
          </Link>
          <Link href="/media" className="block">
            <Card className="h-full transition-colors hover:bg-muted/50">
              <CardHeader>
                <CardTitle>Studio</CardTitle>
                <CardDescription>
                  Media library and content editor. Upload assets, manage media,
                  and build course content with the TipTap editor.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <span className="text-sm font-medium text-primary">
                  Open studio →
                </span>
              </CardContent>
            </Card>
          </Link>
        </div>
      </main>
    </div>
  );
}
