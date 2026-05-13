"use client";

import { useActionState } from "react";
import { createLesson, type CreateLessonState } from "@/lib/actions/lesson";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initialState: CreateLessonState = {};

export function CreateCourseForm() {
  const [state, formAction, isPending] = useActionState(
    createLesson,
    initialState
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-2">
      <div className="min-w-0 flex-1">
        <label htmlFor="title" className="sr-only">
          Course title
        </label>
        <Input
          id="title"
          name="title"
          type="text"
          placeholder="New course title"
          required
          disabled={isPending}
          className="max-w-sm"
        />
      </div>
      <Button type="submit" disabled={isPending}>
        {isPending ? "Creating…" : "Create course"}
      </Button>
      {state?.error && (
        <p className="w-full text-sm text-destructive">{state.error}</p>
      )}
    </form>
  );
}
