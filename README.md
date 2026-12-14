# Tugas Tracker

Tugas Tracker is a student planner built for the RISTEK Web Dev Open Class final project. It keeps assignments, grades, and attendance together by course. You can try the planner with sample data before signing in.

## Run the frontend

From this repo, use Node.js 20.9 or later and npm.

```sh
npm ci
npm run dev
```

Open the [local planner](http://localhost:3000). While signed out, try moving a sample task on the Board or entering a score in Grades. Refreshing the page resets those edits.

To save your own work, start the [backend API](https://github.com/Frsxk/tugas-tracker-backend) and set its `FRONTEND_URL` to `http://localhost:3000`. In this repo, set the API address in `.env.local`, including the `/api` suffix.

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

Restart `npm run dev`, then open the [local registration page](http://localhost:3000/register) to create an account.

## Using the planner

- **Home** shows the next assignments due. The countdown changes shape as the deadline approaches. `H-1` means tomorrow, `Hari H` means today, and `H+1` means one day late.
- **Courses** is where you add a course and enter its credit load (SKS). **Tasks** groups assignments by deadline and lets you filter them by course.
- **Board** shows the same assignments in three columns. Start a task, mark it done, or reopen it.
- **Grades** uses the weights from your syllabus to calculate the range of possible final grades. Pick a target letter to see the average you need on the remaining work. The semester IP (GPA) uses completed course grades weighted by SKS.
- **Absences** tracks attendance one meeting at a time. Izin, Sakit, and Alpa each use one absence. With 14 meetings and an 80% attendance requirement, you can miss two. You can change both settings per course.

## Working on the app

The frontend uses Next.js App Router, React, and TypeScript. Page routes live in [app](app), and their main components live in [components/sections](components/sections). The Material Design 3 colors and typography are in [globals.css](app/globals.css). For changes to the calculations, start with the [grade formulas](lib/grades.ts) or [attendance rules](lib/attendance.ts).

Run `npm run lint` to check the source. `npm test` checks the grade, attendance, and deadline calculations in `lib/`; it needs Node.js 22.18 or later, which runs the TypeScript files directly. For a production build, set `NEXT_PUBLIC_API_URL` before running `npm run build` so the browser bundle uses the intended API. Run `npm start` to serve that build.
