# Psquare control room

One place to run Psquare's marketing. Claude researches ideas, writes drafts and finds companies. People approve everything.

## What it does

- **Approve** an idea, and Claude writes the poster, post, newsletter and message.
- **Change** an idea by writing what you want.
- **Find ideas** and **Find companies** search the web and save the source links.
- Everyone sees changes within a few seconds.
- Once a day, Claude answers waiting messages and writes waiting drafts. On Mondays it also looks for new ideas.

The app never posts, sends or spends anything on social media. That stays with people.

## Built with

Next.js, React, TypeScript, Postgres (Drizzle), the Claude API and Vercel.

## Run it on your computer

You need Node 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # set ROOM_PASSWORD, and ANTHROPIC_API_KEY if you have one
npm run db:seed              # adds starting content
npm run dev                  # opens on http://localhost:3000
```

Without `DATABASE_URL`, the app keeps its data in a small local database in `.data`.

## Put it online with Vercel

1. In Vercel, choose **Add New, Project** and import this repository.
2. Open **Storage** and add a Postgres database, for example Neon. This sets `DATABASE_URL`.
3. In **Settings, Environment Variables**, add:

| Name | What it is |
| --- | --- |
| `ANTHROPIC_API_KEY` | A key from platform.claude.com. Set a monthly spending limit there first |
| `ROOM_PASSWORD` | The password for your team, at least 12 characters |
| `AUTH_SECRET` | Long random text: `openssl rand -hex 32` |
| `CRON_SECRET` | Another long random text |

4. Deploy again. The tables are made during the build.

The daily run starts between 9:00 and 9:59 in India on Vercel's free plan (`vercel.json`).

## Your own content

`data/seed.json` holds your ideas, research and companies. It is not saved in GitHub. To load it, use **Import** in the setup list on the Overview page, or run `npm run db:seed` with `DATABASE_URL` set.

## Checks

```bash
npm run typecheck
npm test
```

The tests use a stand-in for Claude, so they need no key and cost nothing.

## Where things are

| Folder | What is inside |
| --- | --- |
| `app` | Pages and API routes |
| `components` | The screens |
| `lib/ai.ts` | Everything Claude does, and its limits |
| `lib/actions.ts` | Every change a person can make |
| `lib/schema.ts` | The database tables |

## Design

The rules for every screen are in [DESIGN.md](DESIGN.md).
