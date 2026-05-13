import "dotenv/config";
import { courses, users } from "../src/db/schema";
import { db } from "../src/db";

const DEMO_USER_ID = "demo-user";
const COURSE_GOLF_12_ID = "course-golf-12";
const COURSE_GOLF_2004_ID = "course-golf-2004";
const COURSE_ASCO_LEADING_ID = "course-asco-leading";

async function seed() {
  await db
    .insert(users)
    .values({
      id: DEMO_USER_ID,
      email: "demo@example.com",
      name: "Demo User",
    })
    .onConflictDoNothing();

  await db
    .insert(courses)
    .values([
      {
        id: COURSE_GOLF_12_ID,
        title: "Golf Course (SCORM 1.2)",
        description: "Basic run-time calls example - SCORM 1.2",
        scormVersion: "1.2",
        entryPoint: "shared/launchpage.html",
        packagePath: "/scorm-packages/golf-course-12",
      },
      {
        id: COURSE_GOLF_2004_ID,
        title: "Golf Course (SCORM 2004)",
        description: "Basic run-time calls example - SCORM 2004 3rd Edition",
        scormVersion: "2004",
        entryPoint: "shared/launchpage.html",
        packagePath: "/scorm-packages/golf-course-2004",
      },
      {
        id: COURSE_ASCO_LEADING_ID,
        title: "ASCO Leading the Organization Learning Lab",
        description: "ASCO Leading the Organization - SCORM 1.2",
        scormVersion: "1.2",
        entryPoint: "scormdriver/indexAPI.html",
        packagePath:
          "/scorm-packages/asco-leading-the-organization-learning-lab-scorm12-cd7n8_8p",
      },
    ])
    .onConflictDoNothing();

  console.log("Seed complete.");
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
