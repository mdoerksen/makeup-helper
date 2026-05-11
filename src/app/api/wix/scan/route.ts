import { auth } from "@clerk/nextjs/server";
import { supabase } from "@/lib/supabase";
import {
  listWixContacts,
  getOrCreateConversation,
  listConversationMessages,
  extractMessageText,
  contactDisplayName,
  contactEmail,
  contactPhone,
} from "@/lib/wixClient";
import { NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const BOOKING_CLASSIFIER = `You are helping a professional makeup artist manage her client inquiries from her website.
Given a contact form submission or message, answer with a single JSON object:
{ "is_booking_related": boolean, "needs_reply": boolean }

"is_booking_related" = true if the message could be about:
- Any makeup booking inquiry (bridal, wedding, bridesmaid, engagement, elopement)
- Graduation, prom, or school event makeup
- Special occasion makeup (birthday, anniversary, gala, party, photoshoot, editorial)
- A client asking about availability, pricing, or services
- A follow-up about a booking (date, time, location, timeline)
- Deposit or payment related to a booking

"is_booking_related" = false for:
- Spam or irrelevant messages
- General business or supplier inquiries unrelated to a client booking

"needs_reply" = true if the last message was from the client and hasn't been replied to.

Only return JSON.`;

export async function POST() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!process.env.WIX_API_KEY || !process.env.WIX_SITE_ID) {
    return NextResponse.json({ error: "Wix not configured" }, { status: 400 });
  }

  const contacts = await listWixContacts(200);
  let saved = 0;

  for (const contact of contacts) {
    try {
      const conversationId = await getOrCreateConversation(contact.id);
      if (!conversationId) continue;

      const messages = await listConversationMessages(conversationId);
      if (messages.length === 0) continue;

      // Check if already in our database — if so, just update the reply status
      const { data: existing } = await supabase
        .from("email_threads")
        .select("id")
        .eq("wix_conversation_id", conversationId)
        .eq("user_id", userId)
        .single();

      const lastMessage = messages[0]; // sorted newest first
      const needsReply = lastMessage.direction === "PARTICIPANT_TO_BUSINESS";

      if (existing) {
        // Just refresh the reply status so it stays accurate
        await supabase
          .from("email_threads")
          .update({ needs_reply: needsReply })
          .eq("id", existing.id);
        continue;
      }

      // Build a full thread body from all messages
      const allText = messages
        .map((m) => {
          const text = extractMessageText(m);
          const who = m.direction === "PARTICIPANT_TO_BUSINESS" ? "Client" : "You";
          return text ? `${who}: ${text}` : null;
        })
        .filter(Boolean)
        .join("\n\n");

      if (!allText) continue;

      // needsReply already set above

      // Classify with AI
      const snippet = allText.slice(0, 300);
      const classification = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: BOOKING_CLASSIFIER },
          { role: "user", content: snippet },
        ],
        response_format: { type: "json_object" },
        max_tokens: 50,
      });

      const cls = JSON.parse(classification.choices[0].message.content ?? "{}");
      if (!cls.is_booking_related) continue;

      const name = contactDisplayName(contact);
      const email = contactEmail(contact);
      const phone = contactPhone(contact);

      // Use first client message date as received_at
      const firstClientMsg = [...messages].reverse().find(
        (m) => m.direction === "PARTICIPANT_TO_BUSINESS"
      );
      const receivedAt = firstClientMsg?.createdDate ?? messages[messages.length - 1]?.createdDate;

      await supabase.from("email_threads").insert({
        user_id: userId,
        gmail_thread_id: `wix-${conversationId}`,
        subject: `Wix inquiry — ${name}`,
        from_name: name,
        from_email: email || null,
        snippet: allText.slice(0, 200),
        body: allText.slice(0, 5000),
        received_at: receivedAt ?? null,
        needs_reply: needsReply && cls.needs_reply,
        processed: true,
        source: "wix",
        wix_conversation_id: conversationId,
        wix_contact_id: contact.id,
        has_contract: false,
        attachment_ids: [],
      });

      // Store phone on the contact if we have it and later extract a booking
      if (phone) {
        await supabase.from("email_threads")
          .update({ snippet: allText.slice(0, 200) + (phone ? ` | Phone: ${phone}` : "") })
          .eq("wix_conversation_id", conversationId);
      }

      saved++;
    } catch (e) {
      console.error("Error processing Wix contact:", contact.id, e);
    }
  }

  return NextResponse.json({ scanned: contacts.length, saved });
}
