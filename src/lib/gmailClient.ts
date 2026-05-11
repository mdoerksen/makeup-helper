import { google } from "googleapis";
import { getOAuthClient } from "./google";
import { supabase } from "./supabase";

export async function getGmailClient(userId: string) {
  const { data: tokens } = await supabase
    .from("user_tokens")
    .select("*")
    .eq("user_id", userId)
    .single();

  if (!tokens?.google_access_token) throw new Error("Gmail not connected");

  const client = getOAuthClient();
  client.setCredentials({
    access_token: tokens.google_access_token,
    refresh_token: tokens.google_refresh_token,
    expiry_date: tokens.google_token_expiry,
  });

  // Auto-refresh if expired
  client.on("tokens", async (newTokens) => {
    await supabase
      .from("user_tokens")
      .update({
        google_access_token: newTokens.access_token ?? tokens.google_access_token,
        google_token_expiry: newTokens.expiry_date ?? tokens.google_token_expiry,
      })
      .eq("user_id", userId);
  });

  return google.gmail({ version: "v1", auth: client });
}

export async function getCalendarClient(userId: string) {
  const { data: tokens } = await supabase
    .from("user_tokens")
    .select("*")
    .eq("user_id", userId)
    .single();

  if (!tokens?.google_access_token) throw new Error("Google Calendar not connected");

  const client = getOAuthClient();
  client.setCredentials({
    access_token: tokens.google_access_token,
    refresh_token: tokens.google_refresh_token,
    expiry_date: tokens.google_token_expiry,
  });

  return google.calendar({ version: "v3", auth: client });
}

export function decodeBase64(str: string) {
  return Buffer.from(str.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf-8");
}

export type MessagePartLike = {
  mimeType?: string | null;
  body?: { data?: string | null } | null;
  parts?: MessagePartLike[] | null;
};

export function extractBody(payload: MessagePartLike): string {
  if (!payload) return "";

  if (payload.mimeType === "text/plain" && payload.body?.data) {
    return decodeBase64(payload.body.data);
  }

  if (payload.parts) {
    for (const part of payload.parts) {
      if (part.mimeType === "text/plain" && part.body?.data) {
        return decodeBase64(part.body.data);
      }
    }
    for (const part of payload.parts) {
      if (part.mimeType === "text/html" && part.body?.data) {
        return decodeBase64(part.body.data)
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim();
      }
    }
  }

  return "";
}
