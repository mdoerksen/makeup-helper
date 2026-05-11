import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export type Booking = {
  id: string;
  user_id: string;
  client_name: string | null;
  client_email: string | null;
  client_phone: string | null;
  service_type: string | null;
  event_date: string | null;
  event_time: string | null;
  location: string | null;
  price: number | null;
  deposit_paid: boolean;
  deposit_amount: number | null;
  notes: string | null;
  status: "confirmed" | "pending" | "cancelled";
  google_calendar_event_id: string | null;
  gmail_thread_id: string | null;
  created_at: string;
  updated_at: string;
};

export type EmailThread = {
  id: string;
  user_id: string;
  gmail_thread_id: string;
  gmail_message_id: string | null;
  subject: string | null;
  from_email: string | null;
  from_name: string | null;
  snippet: string | null;
  body: string | null;
  received_at: string | null;
  needs_reply: boolean;
  booking_id: string | null;
  processed: boolean;
  created_at: string;
};

export type Contract = {
  id: string;
  user_id: string;
  booking_id: string | null;
  email_thread_id: string | null;
  file_name: string | null;
  file_type: "pdf" | "image" | null;
  extracted_data: Record<string, unknown> | null;
  raw_text: string | null;
  created_at: string;
};
