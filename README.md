# AI Study Planner & Progress Tracker

A beginner-friendly React + Vite study planning and progress tracking web application built with plain CSS, React Context, and browser `LocalStorage` (structured for future migration to Node.js, Express, and MongoDB).

## Features

- **Dashboard**: Quick overview of subjects, completed topics, today's tasks, weekly study hours chart, and upcoming exams.
- **Subjects**: Add, edit, and delete subjects with custom color tags and optional exam dates.
- **Topics**: Track syllabus topics per subject and mark topics as completed.
- **Study Planner**: Schedule study sessions with date, start time, duration, subject, and optional topic. Includes a smart auto-planner that schedules incomplete topics based on exam priority and your daily study hours.
- **Progress Tracker**: Visual progress rings and per-subject completion breakdowns.
- **Settings**: Customize your name, daily study hours by weekday, load sample B.Tech CSE data, or reset stored data.

## Architecture

`Pages & Components -> AppDataContext (React Context) -> storage.js -> LocalStorage`

- Schema versioning (`version: 1`) and safe fallback parsing in `src/services/storage.js`
- Cascade delete rules enforced inside `src/services/storage.js`
- Local `YYYY-MM-DD` date handling in `src/utils/dates.js`

## Getting Started

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
```
