# Makeup Helper

A working makeup artist was manually re-reading client emails and copying booking details into a calendar by hand. Makeup Helper reads that inbox, pulls a booking out of the email or the attached contract, stores it, and pushes the confirmed appointment to Google Calendar.

The dashboard is for that one workflow. Sign-in is Clerk. Gmail and Calendar are a second connection, per user, with the Google tokens stored separately from the Clerk session.

## How it works

**Google connection.** The OAuth flow asks for offline access and only two scopes: `gmail.readonly` and `calendar.events`. The callback stores `google_access_token`, `google_refresh_token`, and `google_token_expiry` on that user's row in `user_tokens`. The Gmail client listens for the OAuth client's `tokens` event and writes the new access token and expiry back, so an expired access token does not send her through the consent screen again.

**Inbox scan.** `POST /api/gmail/scan` lets Gmail do the cheap filtering. The query looks for makeup, bridal, wedding, contract, booking, deposit, availability, and related words, in mail after 2025-01-01, excluding spam and trash. The route pages through the matches, up to 1000 threads. A thread already saved for that user is skipped by `gmail_thread_id`, so running the scan again does not duplicate it. One thread throwing does not stop the rest.

The search cannot tell whether someone is waiting on a reply. For each new thread the route compares the last message's From header with the artist's own address, then calls `gpt-4o-mini` with the subject and snippet. The prompt returns `is_booking_related` and `needs_reply`. The handler keeps the thread either way, because the Gmail query already decided it was in scope, and it saves `needs_reply` only when the header check and the model agree. That call is the only place the model sits on the scan path.

The same pass walks MIME parts for a plain-text body, strips tags when the only part is HTML, and records PDF and image attachments for later.

**Extraction.** Text, a PDF, and a photo of a contract all come back as the same JSON object: client name, email, phone, service, date, start time, location, price, deposit, headcount, how many of those people are brides, duration, and notes. `POST /api/parse` sends text to `gpt-4o-mini`. A PDF goes through `pdf-parse` first, then the same model. An image goes to `gpt-4o` as vision input. All three set `response_format` to `json_object`.

Duration is the artist's rule, written into the system prompt. A bride is 60 minutes. Each bridesmaid or mother is 45. If no bride is mentioned, everyone is 45. The booking is stored with `duration_minutes` already set, which is what calendar sync uses as the length of the event.

Extracting from a saved thread prefers a contract attachment when the scan found one. PDF text goes to `gpt-4o-mini`. An image goes to `gpt-4o`. With no contract text, it uses the email body. A thread that had a contract is saved as `confirmed`. A thread without one is saved as `pending`. The thread is then updated with `booking_id`, so the next extract skips it.

**Wix.** Contacts and Wix Inbox conversations are pulled with cursor pagination. A form submission is flattened into `field: value` lines. A conversation already stored is left in place and only `needs_reply` is refreshed, from whether the newest message is still from the client. New conversations are classified with `gpt-4o-mini`, and a conversation the model marks as unrelated is dropped. Wix has no keyword query in this code, so on that path the model is the filter.

**Calendar sync.** `POST /api/calendar/sync` builds the end time from the start time plus `duration_minutes`. If duration was never stored, it falls back to the same bride and bridesmaid counts, then to 60 minutes. When the booking already has a `google_calendar_event_id`, the route fetches that event. If it is still on the calendar, the route updates it. If Google no longer has it, the route creates a new event and stores the new id. A second sync updates the same event.

**Dashboard.** Home shows the next confirmed booking and how many threads need a reply. Inbox is where Gmail gets connected, and where the Gmail scan, the Wix scan, and bulk extract are started. Bookings and the inbox are paginated. A booking can be edited. Deposits can be marked paid. Parse is the manual path: paste a message, or upload a PDF or image, and get the same JSON back.

## Tech stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS 4
- Clerk
- Supabase
- OpenAI (`gpt-4o-mini` for text, `gpt-4o` for contract images)
- Google APIs for Gmail and Calendar
- Wix Contacts and Wix Inbox

## Local setup

Node.js 20.9 or newer, and npm. This copy was installed and run on macOS (Apple Silicon) with Node 22.

Next.js, Tailwind CSS, and the PDF parser install native binaries for the operating system and CPU where you run the install. Run it on the machine that will run the app.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Running it takes your own accounts. This repo is not wired to a shared backend.

- a Clerk application
- a Supabase project with the tables below
- a Google Cloud OAuth client, with the Gmail API and the Google Calendar API enabled
- an OpenAI API key
- a Wix API key and site id, if you use the Wix scan

Create `.env.local` in the project root. It is gitignored. These are the names, and only the names:

```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
CLERK_SECRET_KEY
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
GOOGLE_REDIRECT_URI
OPENAI_API_KEY
WIX_API_KEY
WIX_SITE_ID
```

`@clerk/nextjs` reads the two Clerk variables. The others are read from `process.env` in `src/`.

For local development, set `GOOGLE_REDIRECT_URI` to `http://localhost:3000/api/auth/google/callback` and add that exact URI as an authorized redirect on the Google OAuth client. The consent screen needs the two scopes above.

Create the Supabase tables before signing in and scanning. This repo has no SQL migration.

## Supabase

Column names below are the ones the queries write and read.

### `user_tokens`

The Google OAuth tokens for one Clerk user. The callback upserts `user_id`, `google_access_token`, `google_refresh_token`, and `google_token_expiry`. Every read uses `.single()` on `user_id`, so that column has to be unique.

### `email_threads`

One saved Gmail thread or Wix conversation.

The scan writes:

- `user_id`
- `gmail_thread_id` (a Wix row stores `wix-` plus the conversation id)
- `gmail_message_id` on Gmail rows, used later to download attachments
- `subject`, `from_name`, `from_email`, `snippet`, `body` (cut at 5000 characters), `received_at`
- `needs_reply`, `has_contract`, `attachment_ids`, `processed`
- `source` (`wix` on Wix rows)
- `wix_conversation_id` and `wix_contact_id` on Wix rows

Later updates set `booking_id`, `needs_reply`, and sometimes `snippet`. The inbox and extract routes look a row up by `id`. The Gmail scan treats (`user_id`, `gmail_thread_id`) as the identity of a thread. The Wix scan treats (`user_id`, `wix_conversation_id`) the same way.

### `bookings`

- `user_id`
- `client_name`, `client_email`, `client_phone`
- `service_type`, `event_date`, `event_time`, `location`
- `price`, `deposit_amount`, `deposit_paid`
- `notes`
- `status`: `confirmed`, `pending`, or `cancelled`
- `gmail_thread_id`
- `num_people`, `num_brides`, `duration_minutes`
- `google_calendar_event_id`, written by calendar sync
- `id`, used by the detail, update, and delete routes

The `Booking` type in `src/lib/supabase.ts` also lists `created_at` and `updated_at`. The queries never write them. They only exist if the table fills them in by default.

### `contracts`

The booking detail page reads `contracts` by `booking_id` and, when rows exist, renders `file_name`, `file_type`, and `extracted_data`. No route in this repo inserts into `contracts`.

## Status

There are no tests. The app is not deployed.

Calendar sync hardcodes the event timezone to `America/New_York` on both `start` and `end` in `src/app/api/calendar/sync/route.ts`. The artist is in Winnipeg, so every synced event is an hour off. Those two fields should be `America/Winnipeg`. The code still sends `America/New_York`.

The Gmail query only includes mail after 2025-01-01.

## Deploying

A Vercel project needs every variable in the list above. Set `GOOGLE_REDIRECT_URI` to `https://<your-domain>/api/auth/google/callback`, and add that URI on the Google OAuth client beside the localhost one. Add the production domain in the Clerk dashboard.

Two things to settle before the URL is public.

The server uses the Supabase anon key for every query, including writes of Google refresh tokens, and it filters by `user_id` in application code. This repo contains no row level security policies. `NEXT_PUBLIC_SUPABASE_ANON_KEY` is a public variable. In the Supabase project, confirm that one signed-in user cannot read another user's `user_tokens`, `email_threads`, or `bookings`.

A scan spends OpenAI credit. The Gmail scan calls `gpt-4o-mini` once per new thread, and one pass can look at up to 1000 threads. Extracting bookings calls a model again, and contract images use `gpt-4o`. The Wix scan calls `gpt-4o-mini` once per new conversation. The rows hold client names, email addresses, phone numbers, message text, and OAuth refresh tokens.

The Wix API key is one key for the whole deployment, not a token per user. Anyone who can sign in and hit the Wix scan reads that same Wix site.
