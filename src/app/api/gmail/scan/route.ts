import { auth } from "@clerk/nextjs/server";
import { supabase } from "@/lib/supabase";
import { getGmailClient, extractBody, type MessagePartLike } from "@/lib/gmailClient";
import { NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const BOOKING_CLASSIFIER = `You are helping a makeup artist manage their inbox.
Given an email subject and snippet, answer with a single JSON object:
{ "is_booking_related": boolean, "needs_reply": boolean }

"is_booking_related" = true if the email is about a booking, appointment, inquiry, contract, or client.
"needs_reply" = true if the LAST message in the thread was NOT from the makeup artist (i.e., a client sent something that hasn't been replied to yet).

Only return JSON.`;

export async function POST() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let gmail;
  try {
    gmail = await getGmailClient(userId);
  } catch {
    return NextResponse.json({ error: "Gmail not connected" }, { status: 400 });
  }

  // Get the user's email address
  const profile = await gmail.users.getProfile({ userId: "me" });
  const myEmail = profile.data.emailAddress ?? "";

  // Fetch up to 200 threads from inbox
  const threadsRes = await gmail.users.threads.list({
    userId: "me",
    maxResults: 200,
    labelIds: ["INBOX"],
  });

  const threadItems = threadsRes.data.threads ?? [];
  let processed = 0;
  let saved = 0;

  for (const threadItem of threadItems) {
    if (!threadItem.id) continue;

    // Skip if already processed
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

      // Parse from name and email
      const fromMatch = fromHeader.match(/^(.*?)\s*<(.+?)>$/) ?? [];
      const fromName = fromMatch[1]?.trim().replace(/^["']|["']$/g, "") ?? fromHeader;
      const fromEmail = fromMatch[2] ?? fromHeader;

      const snippet = firstMessage.snippet ?? "";
      const body = extractBody((firstMessage.payload ?? {}) as MessagePartLike);

      // Check if last message was from someone else (needs reply)
      const lastHeaders = lastMessage.payload?.headers ?? [];
      const lastFrom = lastHeaders.find((h) => h.name?.toLowerCase() === "from")?.value ?? "";
      const needsReply = !lastFrom.toLowerCase().includes(myEmail.toLowerCase());

      // Classify with AI (cheap gpt-4o-mini call)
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
      if (!cls.is_booking_related) continue;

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
