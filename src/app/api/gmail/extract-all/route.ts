import { auth } from "@clerk/nextjs/server";
import { supabase } from "@/lib/supabase";
import { getGmailClient } from "@/lib/gmailClient";
import { NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdf = require("pdf-parse");

const SYSTEM_PROMPT = `You are a booking assistant for a makeup artist (makeup only, no hair).

Duration rules:
- Bride: 60 minutes
- Each bridesmaid or mother: 45 minutes
- If no bride mentioned, all people are 45 min each
- Total duration = (num_brides × 60) + (remaining × 45)

Extract booking details and return a JSON object (use null for anything not found):
{
  "client_name": string | null,
  "client_email": string | null,
  "client_phone": string | null,
  "service_type": string | null,      // e.g. "Bridal makeup", "Special occasion makeup"
  "event_date": string | null,         // ISO format: YYYY-MM-DD
  "event_time": string | null,         // 24h format: HH:MM — START time for makeup
  "location": string | null,
  "price": string | null,              // numeric string only e.g. "350"
  "deposit_amount": string | null,
  "num_people": number | null,         // total people getting makeup
  "num_brides": number | null,         // number of brides (usually 0 or 1)
  "duration_minutes": number | null,   // calculated total duration in minutes
  "notes": string | null               // full timeline if provided, ready-by time, special requests
}

Only return valid JSON.`;

export async function POST() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Get all threads that don't have a booking yet
  const { data: threads } = await supabase
    .from("email_threads")
    .select("*")
    .eq("user_id", userId)
    .eq("processed", true)
    .is("booking_id", null);

  if (!threads || threads.length === 0) {
    return NextResponse.json({ created: 0, message: "No unprocessed threads found" });
  }

  let gmail;
  try {
    gmail = await getGmailClient(userId);
  } catch {
    return NextResponse.json({ error: "Gmail not connected" }, { status: 400 });
  }

  let created = 0;
  const results: { threadId: string; clientName: string | null; status: string }[] = [];

  for (const thread of threads) {
    try {
      let extracted: Record<string, string | null> = {};
      let hasContract = thread.has_contract ?? false;
      let contractText = "";

      // If the thread has contract attachments, try to read them
      if (hasContract && thread.attachment_ids?.length > 0) {
        for (const attachmentId of thread.attachment_ids) {
          try {
            const attachment = await gmail.users.messages.attachments.get({
              userId: "me",
              messageId: thread.gmail_message_id,
              id: attachmentId,
            });

            const data = attachment.data.data;
            if (!data) continue;

            const buffer = Buffer.from(data.replace(/-/g, "+").replace(/_/g, "/"), "base64");

            // Try to parse as PDF
            try {
              const parsed = await pdf(buffer);
              contractText += parsed.text + "\n";
            } catch {
              // It's an image — use GPT-4o vision
              const completion = await openai.chat.completions.create({
                model: "gpt-4o",
                messages: [
                  { role: "system", content: SYSTEM_PROMPT },
                  {
                    role: "user",
                    content: [
                      {
                        type: "image_url",
                        image_url: { url: `data:image/jpeg;base64,${buffer.toString("base64")}` },
                      },
                      { type: "text", text: "Extract all booking details from this contract." },
                    ],
                  },
                ],
                response_format: { type: "json_object" },
              });
              extracted = JSON.parse(completion.choices[0].message.content ?? "{}");
            }
          } catch (e) {
            console.error("Attachment read error:", e);
            hasContract = false;
          }
        }

        // If we got contract text from PDF, extract from that
        if (contractText) {
          const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
              { role: "system", content: SYSTEM_PROMPT },
              { role: "user", content: contractText },
            ],
            response_format: { type: "json_object" },
          });
          extracted = JSON.parse(completion.choices[0].message.content ?? "{}");
        }
      }

      // Fall back to email body if no contract data was extracted
      if (!extracted.client_name && !extracted.event_date) {
        const emailContent = `Subject: ${thread.subject}\nFrom: ${thread.from_name} <${thread.from_email}>\n\n${thread.body ?? thread.snippet}`;
        const completion = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: emailContent },
          ],
          response_format: { type: "json_object" },
        });
        extracted = JSON.parse(completion.choices[0].message.content ?? "{}");
      }

      // Bookings with contracts are confirmed; inquiries without are pending
      const status = hasContract ? "confirmed" : "pending";

      const { data: booking } = await supabase
        .from("bookings")
        .insert({
          user_id: userId,
          client_name: extracted.client_name ?? thread.from_name,
          client_email: extracted.client_email ?? thread.from_email,
          client_phone: extracted.client_phone ?? null,
          service_type: extracted.service_type ?? null,
          event_date: extracted.event_date ?? null,
          event_time: extracted.event_time ?? null,
          location: extracted.location ?? null,
          price: extracted.price ? parseFloat(extracted.price) : null,
          deposit_amount: extracted.deposit_amount ? parseFloat(extracted.deposit_amount) : null,
          notes: extracted.notes ?? null,
          status,
          gmail_thread_id: thread.gmail_thread_id,
          num_people: extracted.num_people ?? null,
          num_brides: extracted.num_brides ?? null,
          duration_minutes: extracted.duration_minutes ?? null,
        })
        .select()
        .single();

      if (booking) {
        await supabase
          .from("email_threads")
          .update({ booking_id: booking.id })
          .eq("id", thread.id);

        created++;
        results.push({ threadId: thread.id, clientName: booking.client_name, status });
      }
    } catch (e) {
      console.error("Error extracting booking for thread:", thread.id, e);
    }
  }

  return NextResponse.json({ created, results });
}
