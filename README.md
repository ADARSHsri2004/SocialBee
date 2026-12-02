# SocialBee

A college-only social app for verified students, club leads and admins. It puts campus events, official notices and posts in one place, instead of scattered across WhatsApp groups, notice boards and email.

Only email addresses ending in `@iiitbh.ac.in` can sign up (set by `COLLEGE_EMAIL_DOMAIN` in `apps/api/.env`).

## What it does

| Role          | Can do                                                                                                                                                                                               |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Student**   | Browse the feed, post (text, one optional photo, a category), like, comment, follow clubs and people, RSVP to events, add events to their calendar, search, report posts, request the club lead role |
| **Club lead** | Everything a student can, plus post as their club and create events for it (an admin approves each event before students see it)                                                                     |
| **Admin**     | Approve or decline role requests and events, hide reported posts, suspend or reinstate people, post official notices, read the audit log                                                             |

Not in the MVP (deferred): push notifications, a professor role, nested replies, full-text search, background jobs and email digests, an admin web dashboard, event reminders.

## How it is built

A pnpm monorepo with three packages:

| Path              | What it is                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------ |
| `apps/mobile`     | The app: Expo, React Native, TypeScript, Expo Router, TanStack Query. Android first.       |
| `apps/api`        | The backend: NestJS on Fastify, Prisma with PostgreSQL, JWT auth, Zod validation, OpenAPI. |
| `packages/shared` | Zod schemas and response types used by both the app and the API.                           |

Supporting pieces, started by `docker-compose.yml` for local development:

- **PostgreSQL 17**: the database.
- **S3-compatible storage (RustFS)**: stands in for Cloudflare R2. Photos upload straight to it using presigned URLs.
- **Mailpit**: catches the OTP emails so nothing real is sent. Read them at http://localhost:8025.

## Quick start

You need Node 24 or newer, pnpm, and Docker Desktop. For the app you also need an Android emulator or a phone with Expo Go.

```bash
pnpm install
pnpm --filter @socialbee/shared build        # the API reads the compiled shared package

cp apps/api/.env.example apps/api/.env       # then edit values if you need to
pnpm db:up                                   # PostgreSQL, storage, Mailpit
pnpm --filter @socialbee/api db:deploy       # create the tables
pnpm db:seed                                 # demo accounts, clubs, posts, events

pnpm api                                     # API on http://localhost:3000
```

Then, in a second terminal, run the app:

```bash
adb reverse tcp:3000 tcp:3000                # let the emulator or USB phone reach the API
adb reverse tcp:9000 tcp:9000                # ...and photo storage
pnpm mobile                                  # press "a" for Android
```

The app talks to `http://localhost:3000/v1` by default. For a deployed API, set `EXPO_PUBLIC_API_URL`. If your college domain is not `@iiitbh.ac.in`, set `COLLEGE_EMAIL_DOMAIN` on the API and `EXPO_PUBLIC_COLLEGE_DOMAIN` for the app.

### Demo accounts

`pnpm db:seed` creates these, all with the password `password123`. The login screen has buttons that fill them in during development.

| Account                    | Role                                        |
| -------------------------- | ------------------------------------------- |
| `aarav.mehta@iiitbh.ac.in` | Student                                     |
| `ishita@iiitbh.ac.in`      | Club lead (Design Collective, Film Society) |
| `kabir@iiitbh.ac.in`       | Club lead (Robotics Club, Debate Union)     |
| `registrar@iiitbh.ac.in`   | Admin                                       |

**Never run the seed against a deployed database.** These passwords are public.

### A good demo path

1. Log in as the student and RSVP to an event.
2. Request the club lead role from the **You** tab.
3. Log out and log in as `registrar`. Approve the request under **You > Admin tools**.
4. Log in as the new lead and create an event from the **+** button. It shows as "Waiting for admin approval".
5. Log in as `registrar` again and approve the event.
6. As any student, report a post. As `registrar`, hide it from **Admin tools > Reports** and see it recorded in the log.

## Everyday commands

| Command                                   | What it does                                                            |
| ----------------------------------------- | ----------------------------------------------------------------------- |
| `pnpm api`                                | Run the API with reload                                                 |
| `pnpm mobile`                             | Start the Expo dev server                                               |
| `pnpm test`                               | Backend tests (needs Docker running; they start a throwaway PostgreSQL) |
| `pnpm lint`                               | ESLint                                                                  |
| `pnpm format` / `pnpm format:check`       | Prettier                                                                |
| `pnpm typecheck`                          | TypeScript across all packages                                          |
| `pnpm build`                              | Build the shared package and the API                                    |
| `pnpm db:up` / `pnpm db:seed`             | Start local services / load demo data                                   |
| `pnpm --filter @socialbee/api db:migrate` | Create a new migration after editing `apps/api/prisma/schema.prisma`    |

## API

All routes are under `/v1` and need a bearer token except sign-up, login, refresh, health and the docs.

- Interactive docs: http://localhost:3000/v1/docs
- OpenAPI 3.1 JSON: http://localhost:3000/v1/openapi.json

The document is generated from the code. Request bodies come from the same Zod schemas the routes validate with. Responses are listed by status code only.

Auth in short: sign up with a college email, receive a 6-digit code, verify it, and get an access token (15 minutes) plus a refresh token. Refresh tokens rotate on every use, and presenting an old one ends the whole session. Passwords are hashed with Argon2id. Suspending a user takes effect on their next request.

## Where things are

```
apps/api/src/
  auth/            sign-up, OTP, login, refresh, the global auth guard, policies.ts (who may do what)
  posts/  clubs/  events/  search/  notifications/  admin/  storage/  openapi/
  prisma/          database client
apps/api/prisma/   schema.prisma and migrations
apps/api/test/     end-to-end tests against a real PostgreSQL
apps/mobile/app/   screens (Expo Router: file path is the route)
apps/mobile/src/   api client and hooks, theme tokens, shared UI components
```

Authorization rules live in `apps/api/src/auth/policies.ts` as small pure functions, so they are easy to read and test.

## Contributing

- Commits follow [Conventional Commits](https://www.conventionalcommits.org) (for example `feat(events): cap RSVPs`). A commit hook checks this and runs the formatter on changed files.
- Pull requests run CI: lint, formatting, type check, backend tests and a build.
- Prettier settings are in `.prettierrc.json`. The repo is formatted with them, so keep your editor on the same config.

## Known limits

- The feed returns the latest 50 posts, with no paging yet.
- No push notifications and no event reminders yet.
- Photo upload has only been tried against the local storage container, not Cloudflare R2.
- Local storage is RustFS rather than MinIO, because MinIO no longer publishes public images. The API only speaks S3, so it works with R2 unchanged.
- Hosting is not set up yet. The plan is Render for the API, Neon for PostgreSQL, Resend for email, Cloudflare R2 for photos, and Expo EAS for the Android build.
- The name "SocialBee" is already used by a social media scheduling tool. Check the Play Store before publishing, and consider "SocialBee Campus".
