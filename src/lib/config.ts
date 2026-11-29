import type { PaduraEventDoc } from "@/types/event";

export const EVENT_DOC_COLLECTION = "events";
export const EVENT_DOC_ID = "padura2026";

export const CACHE_STORAGE_KEY = "padura2026_schedule_cache_v1";
export const PREP_ACT_STORAGE_KEY = "padura2026_selected_act_id_v1";
export const LOCALE_STORAGE_KEY = "padura2026_locale_v1";
export const THEME_STORAGE_KEY = "padura2026_theme_v1";

export const DEFAULT_EVENT_DATE_ISO =
  process.env.NEXT_PUBLIC_EVENT_DATE_ISO || "2026-12-04T18:00:00+05:30";

export const DEFAULT_REHEARSAL_DATE_ISO =
  process.env.NEXT_PUBLIC_REHEARSAL_DATE_ISO || "2026-12-02T15:00:00+05:30";

export const DEFAULT_VENUE =
  process.env.NEXT_PUBLIC_EVENT_VENUE || "Cybe Theater";

export const DEFAULT_REHEARSAL_VENUE =
  process.env.NEXT_PUBLIC_REHEARSAL_VENUE || "A7 Building";

export const DEFAULT_VENUE_SI =
  "ධර්මාලෝක ශාලාව, කැලණිය විශ්වවිද්‍යාලය";

export const DEFAULT_TAGLINE_SI =
  "ගිම්හානය මතින් වසන්තයක අඬහැරය නගනු වස්...";

export const DEFAULT_EVENT_DATA: PaduraEventDoc = {
  eventTitle: "පැදුර (Padura) 2026",
  eventDateISO: DEFAULT_EVENT_DATE_ISO,
  rehearsalDateISO: DEFAULT_REHEARSAL_DATE_ISO,
  venue: DEFAULT_VENUE,
  rehearsalVenue: DEFAULT_REHEARSAL_VENUE,
  venueSi: DEFAULT_VENUE_SI,
  taglineSi: DEFAULT_TAGLINE_SI,
  mode: "live",
  delayMinutes: 0,
  announcement: {
    enabled: true,
    message:
      "Welcome to පැදුර 2026! Please keep phones on silent inside the auditorium.",
    messageSi:
      "පැදුර 2026 වෙත සාදරයෙන් පිළිගනිමු! ශාලාව තුළ දුරකථන නිහඬව තබා ගන්න.",
  },
  items: [
    {
      id: "item-01",
      order: 1,
      title: "Oil Lamp Lighting & Opening Ceremony",
      titleSi: "පහන් දැල්වීම සහ සමාරම්භක උළෙල",
      category: "Ceremony",
      performers: "Students' Council & Academic Staff",
      plannedTime: "18:00",
      durationMinutes: 15,
      status: "previous",
      stageNotes:
        "Brass oil lamp placed center-stage. Podium mic 1 & 2 active. Warm amber wash.",
    },
    {
      id: "item-02",
      order: 2,
      title: "Pooja Natuma — Welcome Dance",
      titleSi: "පූජා නැටුම — පිළිගැනීමේ නර්තනය",
      category: "Dance",
      performers: "Faculty Dancing Circle",
      plannedTime: "18:15",
      durationMinutes: 10,
      status: "ongoing",
      stageNotes:
        "Stage hands clear oil lamp prior to curtain rise. Track 01 cued from FOH.",
    },
    {
      id: "item-03",
      order: 3,
      title: "Wasanthaye Haduwa — Acoustic Medley",
      titleSi: "වසන්තයේ හාදුව — ගීත එකතුව",
      category: "Music",
      performers: "Science Acoustics Ensemble",
      plannedTime: "18:25",
      durationMinutes: 15,
      status: "upcoming",
      stageNotes:
        "4 vocal mics + 2 acoustic guitar DI lines + cajon mic. Blue/gold backlight.",
    },
    {
      id: "item-04",
      order: 4,
      title: "Kalpana — Stage Drama (Act I)",
      titleSi: "කල්පනා — වේදිකා නාට්‍යය",
      category: "Drama",
      performers: "Kelani Science Drama Guild",
      plannedTime: "18:40",
      durationMinutes: 25,
      status: "upcoming",
      stageNotes:
        "Props: wooden bench & lantern set during 2-min blackout. 3 wireless headset mics.",
    },
    {
      id: "item-05",
      order: 5,
      title: "Live Canvas & Shadow Storytelling",
      titleSi: "සජීවී චිත්‍ර සහ සෙවනැලි රංගනය",
      category: "Art",
      performers: "Visual Arts & Fine Arts Collective",
      plannedTime: "19:05",
      durationMinutes: 15,
      status: "upcoming",
      stageNotes:
        "Easel spotlight stage-left; projector screen lowered at center backdrop.",
    },
    {
      id: "item-06",
      order: 6,
      title: "Kandyan & Fusion Rhythm Finale",
      titleSi: "උඩරට හා නවීන නර්තන අවසන් අංගය",
      category: "Dance",
      performers: "Padura Finale Troupe",
      plannedTime: "19:20",
      durationMinutes: 20,
      status: "upcoming",
      stageNotes:
        "Full stage percussion setup. Confetti/haze cue on final drum crescendo.",
    },
    {
      id: "item-07",
      order: 7,
      title: "Vote of Thanks & Closing Chorus",
      titleSi: "ස්තූති කතාව සහ සමාප්ති ගීතය",
      category: "Ceremony",
      performers: "Organizing Committee & All Performers",
      plannedTime: "19:40",
      durationMinutes: 15,
      status: "upcoming",
      stageNotes: "Full house lights up at 50% for closing group photo.",
    },
  ],
};
