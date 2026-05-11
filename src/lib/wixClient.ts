const WIX_API_BASE = "https://www.wixapis.com";

function wixHeaders() {
  return {
    "Content-Type": "application/json",
    "Authorization": process.env.WIX_API_KEY!,
    "wix-site-id": process.env.WIX_SITE_ID!,
  };
}

export type WixContact = {
  id: string;
  info?: {
    name?: { first?: string; last?: string };
    emails?: { email?: string }[];
    phones?: { phone?: string }[];
  };
  primaryInfo?: { email?: string; phone?: string };
};

export type WixMessage = {
  id: string;
  conversationId: string;
  direction: "BUSINESS_TO_PARTICIPANT" | "PARTICIPANT_TO_BUSINESS";
  createdDate: string;
  payload?: {
    text?: { content?: string };
    form?: { fields?: { name?: string; value?: string }[] };
    templateId?: string;
  };
  channelType?: string;
};

export async function listWixContacts(limit = 100): Promise<WixContact[]> {
  let allContacts: WixContact[] = [];
  let cursor: string | null = null;

  while (allContacts.length < limit) {
    const body: Record<string, unknown> = {
      query: {
        paging: { limit: Math.min(50, limit - allContacts.length) },
      },
    };
    if (cursor) body.query = { ...body.query as object, cursorPaging: { cursor, limit: 50 } };

    const res = await fetch(`${WIX_API_BASE}/contacts/v4/contacts/query`, {
      method: "POST",
      headers: wixHeaders(),
      body: JSON.stringify(body),
    });

    if (!res.ok) break;
    const data = await res.json();
    const contacts: WixContact[] = data.contacts ?? [];
    allContacts = allContacts.concat(contacts);

    const nextCursor = data.metadata?.cursors?.next;
    if (!nextCursor || contacts.length === 0) break;
    cursor = nextCursor;
  }

  return allContacts;
}

export async function getOrCreateConversation(contactId: string): Promise<string | null> {
  const res = await fetch(`${WIX_API_BASE}/inbox/v2/conversations`, {
    method: "POST",
    headers: wixHeaders(),
    body: JSON.stringify({ participantId: { contactId } }),
  });

  if (!res.ok) return null;
  const data = await res.json();
  return data.conversation?.id ?? null;
}

export async function listConversationMessages(conversationId: string): Promise<WixMessage[]> {
  const res = await fetch(
    `${WIX_API_BASE}/inbox/v2/messages?conversationId=${conversationId}&visibility=BUSINESS_AND_PARTICIPANT`,
    { method: "GET", headers: wixHeaders() }
  );

  if (!res.ok) return [];
  const data = await res.json();
  return data.messages ?? [];
}

export function extractMessageText(message: WixMessage): string {
  // Plain text message
  if (message.payload?.text?.content) {
    return message.payload.text.content;
  }

  // Form submission — flatten field name/value pairs
  if (message.payload?.form?.fields) {
    return message.payload.form.fields
      .filter((f) => f.name && f.value)
      .map((f) => `${f.name}: ${f.value}`)
      .join("\n");
  }

  return "";
}

export function contactDisplayName(contact: WixContact): string {
  const first = contact.info?.name?.first ?? "";
  const last = contact.info?.name?.last ?? "";
  const full = [first, last].filter(Boolean).join(" ");
  if (full) return full;
  return contact.info?.emails?.[0]?.email ?? contact.primaryInfo?.email ?? "Unknown";
}

export function contactEmail(contact: WixContact): string {
  return contact.info?.emails?.[0]?.email ?? contact.primaryInfo?.email ?? "";
}

export function contactPhone(contact: WixContact): string {
  return contact.info?.phones?.[0]?.phone ?? contact.primaryInfo?.phone ?? "";
}
