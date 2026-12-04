export type Locale = "en" | "si";

export type ItemCategory = "Drama" | "Music" | "Dance" | "Art" | "Ceremony";

export type ItemStatus = "previous" | "ongoing" | "upcoming" | "delayed";

export type ScheduleMode = "live" | "rehearsal";

export interface AgendaItem {
  id: string;
  order: number;
  agendaNumber?: string;
  title: string;
  titleSi?: string;
  category: ItemCategory;
  performers: string;
  plannedTime: string; // 24-hour "HH:mm"
  durationMinutes?: number;
  status: ItemStatus;
  stageNotes?: string;
}

export interface EventAnnouncement {
  enabled: boolean;
  message: string;
  messageSi?: string;
}

export interface PaduraEventDoc {
  eventTitle: string;
  eventDateISO: string;
  rehearsalDateISO?: string;
  venue: string;
  rehearsalVenue?: string;
  venueSi: string;
  taglineSi: string;
  mode: ScheduleMode;
  delayMinutes: number;
  announcement: EventAnnouncement;
  items: AgendaItem[];
  removedItems?: AgendaItem[];
  updatedAt?: string;
}
