import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdf = require("pdf-parse");

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SYSTEM_PROMPT = `You are a booking assistant for a makeup artist (makeup only, no hair).

Pricing rules for duration:
- Bride: 60 minutes
- Each bridesmaid or mother: 45 minutes
- If no bride is mentioned, assume all people are bridesmaids/mothers (45 min each)
- Total duration = (num_brides × 60) + (remaining people × 45)

Extract booking details and return a JSON object (use null for anything not found):
{
  "client_name": string | null,
  "client_email": string | null,
  "client_phone": string | null,
  "service_type": string | null,      // e.g. "Bridal makeup", "Special occasion makeup"
  "event_date": string | null,         // ISO format: YYYY-MM-DD
  "event_time": string | null,         // 24h format: HH:MM — the START time for makeup
  "location": string | null,
  "price": string | null,              // numeric string e.g. "350"
  "deposit_amount": string | null,
  "num_people": number | null,         // total number of people getting makeup
  "num_brides": number | null,         // number of brides (usually 0 or 1)
  "duration_minutes": number | null,   // calculated total duration in minutes
  "notes": string | null               // full timeline if provided, ready-by time, special requests
}

Only return valid JSON. No explanation or markdown.`;

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const contentType = req.headers.get("content-type") ?? "";
  let textContent = "";
  let isImage = false;
  let imageBase64 = "";
  let imageMimeType = "";

  if (contentType.includes("application/json")) {
    const body = await req.json();
    textContent = body.text ?? "";
  } else if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    const file = form.get("file") as File | null;
    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    if (file.type === "application/pdf") {
      try {
        const parsed = await pdf(buffer);
        textContent = parsed.text;
      } catch {
        return NextResponse.json({ error: "Could not read PDF" }, { status: 400 });
      }
    } else if (file.type.startsWith("image/")) {
      isImage = true;
      imageBase64 = buffer.toString("base64");
      imageMimeType = file.type;
    } else {
      return NextResponse.json({ error: "Unsupported file type" }, { status: 400 });
    }
  }

  try {
    let completion;

    if (isImage) {
      completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: { url: `data:${imageMimeType};base64,${imageBase64}` },
              },
              { type: "text", text: "Extract all booking details from this contract image." },
            ],
          },
        ],
        response_format: { type: "json_object" },
      });
    } else {
      completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: textContent },
        ],
        response_format: { type: "json_object" },
      });
    }

    const result = JSON.parse(completion.choices[0].message.content ?? "{}");
    return NextResponse.json(result);
  } catch (e) {
    console.error("OpenAI parse error:", e);
    return NextResponse.json({ error: "AI parsing failed" }, { status: 500 });
  }
}
