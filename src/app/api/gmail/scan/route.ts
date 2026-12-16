import { auth } from "@clerk/nextjs/server";
import { supabase } from "@/lib/supabase";
import { getGmailClient, extractBody, MessagePartLike } from "@/lib/gmailClient";
import { NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const BOOKING_CLASSIFIER = `You are helping a professional makeup artist manage her client inbox.
Given an email subject and snippet, answer with a single JSON object:
{ "is_booking_related": boolean, "needs_reply": boolean }

"is_booking_related" = true if the email could be about:
- Any makeup booking or inquiry (bridal, wedding, engagement, bridesmaid, elopement)
- Graduation, prom, or school event makeup
- Special occasion makeup (birthday, anniversary, gala, party, photoshoot, editorial)
- A signed contract or booking form from a client
- A client asking about availability, pricing, or services
- A follow-up about an existing booking (date, time, location, schedule)
- Any email where someone is asking to book or has already booked makeup services
- Deposit or payment confirmation related to a booking

"is_booking_related" = false for:
- Spam, newsletters, promotions, brand deals
- Supplier or product emails
- General business admin unrelated to a specific client booking

"needs_reply" = true if the last message was from a client and hasn't been replied to yet.

Only return JSON.`;

type GmailPart = {
  mimeType?: string | null;
  filename?: string | null;
  body?: { attachmentId?: string | null; data?: string | null; size?: number } | null;
  parts?: GmailPart[] | null;
};

function findAttachments(parts: GmailPart[]): { filename: string; attachmentId: string; mimeType: string }[] {
  const attachments: { filename: string; attachmentId: string; mimeType: string }[] = [];
  for (const part of parts) {
    if (part.filename && part.body?.attachmentId) {
      const mime = part.mimeType ?? "";
      if (mime === "application/pdf" || mime.startsWith("image/")) {
        attachments.push({
          filename: part.filename,
          attachmentId: part.body.attachmentId,
          mimeType: mime,
        });
      }
    }
    if (part.parts) {
      attachments.push(...findAttachments(part.parts));
    }
  }
  return attachments;
}

export async function POST() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let gmail;
  try {
    gmail = await getGmailClient(userId);
  } catch {
    return NextResponse.json({ error: "Gmail not connected" }, { status: 400 });
  }

  const profile = await gmail.users.getProfile({ userId: "me" });
  const myEmail = profile.data.emailAddress ?? "";

  // Search all mail (not just inbox) for anything makeup/booking related
  // Using Gmail's own search avoids the fixed-count limit problem
  const SEARCH_QUERY = [
    "after:2025/01/01",
    "-in:spam -in:trash",
    "(makeup OR bridal OR bride OR bridesmaid OR wedding OR elopement",
    "OR graduation OR prom OR photoshoot OR editorial OR gala",
    "OR contract OR booking OR \"book you\" OR \"looking to book\"",
    "OR deposit OR payment OR availability OR pricing OR schedule)",
  ].join(" ");

  // Paginate through all matching threads (up to 1000)
  const threadItems: { id?: string | null; snippet?: string | null }[] = [];
  let pageToken: string | undefined;
  do {
    const page = await gmail.users.threads.list({
      userId: "me",
      maxResults: 500,
      q: SEARCH_QUERY,
      pageToken,
    });
    threadItems.push(...(page.data.threads ?? []));
    pageToken = page.data.nextPageToken ?? undefined;
  } while (pageToken && threadItems.length < 1000);

  let processed = 0;
  let saved = 0;

  for (const threadItem of threadItems) {
    if (!threadItem.id) continue;

    const { data: existing } = await supabase
      .from("email_threads")
      .select("id")
      .eq("gmail_thread_id", threadItem.id)
      .eq("user_id", userId)
      .single();

    if (existing) continue;

    try {
      const thread = await gmail.users.threads.get({
        userId: "me",
        id: threadItem.id,
        format: "full",
      });

      const messages = thread.data.messages ?? [];
      if (messages.length === 0) continue;

      const firstMessage = messages[0];
      const lastMessage = messages[messages.length - 1];

      const headers = firstMessage.payload?.headers ?? [];
      const subject = headers.find((h) => h.name?.toLowerCase() === "subject")?.value ?? "";
      const fromHeader = headers.find((h) => h.name?.toLowerCase() === "from")?.value ?? "";
      const dateHeader = headers.find((h) => h.name?.toLowerCase() === "date")?.value ?? "";

      const fromMatch = fromHeader.match(/^(.*?)\s*<(.+?)>$/) ?? [];
      const fromName = fromMatch[1]?.trim().replace(/^["']|["']$/g, "") ?? fromHeader;
      const fromEmail = fromMatch[2] ?? fromHeader;

      const snippet = firstMessage.snippet ?? "";
      const body = extractBody(firstMessage.payload as MessagePartLike ?? {});

      const lastHeaders = lastMessage.payload?.headers ?? [];
      const lastFrom = lastHeaders.find((h) => h.name?.toLowerCase() === "from")?.value ?? "";
      const needsReply = !lastFrom.toLowerCase().includes(myEmail.toLowerCase());

      // Detect PDF/PNG attachments across all messages in the thread
      const allAttachments: { filename: string; attachmentId: string; mimeType: string }[] = [];
      for (const message of messages) {
        if (message.payload?.parts) {
          allAttachments.push(...findAttachments(message.payload.parts as GmailPart[]));
        }
      }
      const hasContract = allAttachments.length > 0;

      // Gmail search already filtered for booking keywords, so we trust it
      // AI is only used to determine needs_reply
      const classification = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: BOOKING_CLASSIFIER },
          { role: "user", content: `Subject: ${subject}\nSnippet: ${snippet}` },
        ],
        response_format: { type: "json_object" },
        max_tokens: 50,
      });

      const cls = JSON.parse(classification.choices[0].message.content ?? "{}");
      // Don't skip on is_booking_related=false — Gmail search already confirmed relevance

      await supabase.from("email_threads").insert({
        user_id: userId,
        gmail_thread_id: threadItem.id,
        gmail_message_id: firstMessage.id,
        subject,
        from_name: fromName,
        from_email: fromEmail,
        snippet,
        body: body.slice(0, 5000),
        received_at: dateHeader ? new Date(dateHeader).toISOString() : null,
        needs_reply: needsReply && cls.needs_reply,
        has_contract: hasContract,
        attachment_ids: allAttachments.map((a) => a.attachmentId),
        processed: true,
      });

      saved++;
    } catch (e) {
      console.error("Error processing thread:", threadItem.id, e);
    }

    processed++;
  }

  return NextResponse.json({ processed, saved });
}
