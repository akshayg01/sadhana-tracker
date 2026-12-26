import type { FieldOverrides } from "./recordFields";

export type Role = "devotee" | "coordinator" | "admin";

export interface Profile {
  user_id: string;
  devotee_id: string | null;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  report_whatsapp: string | null;
  address: string | null;
  group_name: string | null;
  group_id: string | null;
  role: Role;
  active: boolean;
  /** Own daily-form choices; override the group's. Absent before migration 008. */
  record_fields?: FieldOverrides;
}

/** Attendance answers: "meditation" = yes, with deep meditation. */
export const ATTENDANCE = ["meditation", "yes", "no"] as const;
export type Attendance = (typeof ATTENDANCE)[number];

export interface DailyRecord {
  id: string;
  user_id: string;
  record_date: string; // YYYY-MM-DD (local)
  rounds: number;
  wake_time: string | null; // HH:MM local wall-clock
  mangal_arati: Attendance | null; // null = not answered
  guru_puja: Attendance | null;
  japa_finish_time: string | null; // HH:MM local wall-clock
  services: string | null;
  studies: string | null;
  sleep_time: string | null; // HH:MM local wall-clock
  reflection: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReadingSession {
  id: string;
  record_id: string;
  user_id: string;
  book_title: string;
  section: string | null;
  minutes: number;
}

export interface HearingSession {
  id: string;
  record_id: string;
  user_id: string;
  lecture_title: string;
  speaker: string | null;
  source: string | null;
  minutes: number;
}

export interface Target {
  id: string;
  user_id: string | null; // null = congregation-recommended, or a group's (group_id set)
  group_id?: string | null; // set on group_targets rows only
  // null (group rows only) = follow the recommended value
  japa_rounds: number | null;
  reading_minutes: number | null;
  hearing_minutes: number | null;
  effective_from: string;
  created_at?: string;
}
