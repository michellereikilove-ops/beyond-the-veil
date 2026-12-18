export type Tradition = "western" | "vedic";

export interface Planet {
  key: string;
  name: string;
  glyph: string;
  lon: number;
  sign: string;
  pos: string;
  dms: string;
  house: number;
  house_label: string;
  retrograde: boolean;
  nakshatra?: string;
}

export interface TransitRow {
  key: string;
  g: string;
  name: string;
  pos: string;
  house: string;
  house_number: number;
  meaning: string;
  lon: number;
  retrograde: boolean;
}

export interface AspectRow {
  title: string;
  glyph: string;
  kind: "Fusion" | "Flow" | "Tension";
  col: string;
  note: string;
  span: "Hours" | "Days" | "Weeks" | "Months";
  wpct: string;
  dates: string;
  peak: string;
  orb: string;
  start_utc: string;
  end_utc: string;
  peak_utc: string;
  exact_utc: string[];
  type: "transit-natal" | "sky";
}

export interface TodayReading {
  profile: string;
  tradition: Tradition;
  date: string;
  weekday: string;
  date_label: string;
  display_tz: string;
  writer: "claude" | "template";
  word: string;
  quote: { text: string; author: string; source: string; id: string };
  todays: string;
  contemplation: string;
  story: string;
  practice: {
    crystal: string;
    crystal_why: string;
    color: string;
    color_hex: string;
    color_why: string;
    breath_title: string;
    breath: string;
    small_act: string;
  };
  moon: {
    title: string;
    sign: string;
    phase: string;
    waxing: boolean;
    illumination: number;
    detail: string[];
    nakshatra?: { name: string; pada: number; lord: string };
  };
  transits: TransitRow[];
  aspects: AspectRow[];
  natal: {
    tradition: Tradition;
    zodiac: string;
    house_system: string;
    ascendant: { lon: number; sign: string; dms: string };
    midheaven: { lon: number; sign: string; dms: string };
    cusps: number[];
    planets: Planet[];
    lagna?: string;
    moon_sign?: string;
    sun_sign?: string;
    moon_nakshatra?: { name: string; pada: number; lord: string };
    dasha?: {
      mahadasha: string;
      mahadasha_end: string;
      antardasha: string;
      antardasha_end: string;
    };
  };
}

export interface NatalChart {
  tradition: Tradition;
  zodiac: string;
  house_system: string;
  birth: { name: string; date: string; time: string; place: string; tz: string; birth_local: string; birth_utc: string; time_unknown?: boolean };
  ascendant: { lon: number; sign: string; dms: string; nakshatra?: string };
  midheaven: { lon: number; sign: string; dms: string };
  cusps: number[];
  planets: Planet[];
  time_unknown?: boolean;
  lagna?: string;
  moon_sign?: string;
  sun_sign?: string;
  moon_nakshatra?: { name: string; pada: number; lord: string };
  dasha?: {
    mahadasha: string; mahadasha_start: string; mahadasha_end: string;
    antardasha: string; antardasha_start: string; antardasha_end: string;
  } | null;
}

export interface ChartResponse {
  chart: NatalChart;
  sky?: { key: string; g: string; name: string; lon: number; pos: string; house: string; house_number: number; retrograde: boolean }[];
  sky_date?: string;
}

export interface Person {
  id: string;
  name: string;
  relationship: string;
  created: string;
  birth: { name: string; date: string; time: string; place: string; lat: number; lon: number; tz: string; time_unknown?: boolean };
}

export interface SynastryReading {
  person: Person;
  tradition: Tradition;
  writer: "claude" | "template";
  word: string;
  quote: { id: string; text: string; author: string; source: string };
  connection: string;
  story: string;
  aspects: { title: string; glyph: string; kind: "Fusion" | "Flow" | "Tension"; col: string; their: string; mine: string; their_lon: number; my_lon: number; note: string }[];
  overlays: { key: string; g: string; name: string; planet: string; house: string; house_number: number; note: string }[];
  ashtakoota?: {
    total: number; max: number; note: string;
    kootas: { name: string; meaning: string; score: number; max: number; w: string }[];
    moon_a: { nakshatra: string }; moon_b: { nakshatra: string };
  } | null;
  their_time_unknown: boolean;
  mine: NatalChart;
  theirs: { planets: Planet[]; ascendant: { lon: number; sign: string; dms: string }; time_unknown?: boolean };
}

export type EventKind = "Station" | "Lunation" | "Tension" | "Flow" | "Ingress" | "Void Moon";

export interface SkyEvent {
  id: string;
  kind: EventKind;
  color: string;
  title: string;
  tip: string;
  weight: number;
  utc: string;
  local: string;
  date: string;
  time: string;
  end_date?: string;
  end_time?: string;
  house?: number;
  house_label?: string;
  eclipse?: "solar" | "lunar";
  phase?: string;
}

export interface CalendarDay { date: string; dow: string; n: number; events: SkyEvent[] }

export interface RetroBand {
  body: string; name: string; sign: string; start: string | null; end: string | null;
  left: number; width: number; tip: string;
}

interface CalendarBase {
  tradition: Tradition;
  title: string;
  today: string;
  days: CalendarDay[];
  legend: { kind: EventKind; color: string }[];
}

export interface CalendarWeek extends CalendarBase {
  view: "week";
  start: string;
  end: string;
  is_current: boolean;
  plan: { label: string; text: string; color: string }[];
  prev: string;
  next: string;
}

export interface CalendarMonth extends CalendarBase {
  view: "month";
  month: string;
  first_weekday: number;
  bands: RetroBand[];
  mercury_note: string | null;
  prev: string;
  next: string;
}

export interface ForecastItem {
  date: string; iso: string | null; title: string; note: string; kind: string; color: string; pos?: number;
}

export interface ForecastMonth {
  view: "month"; tradition: Tradition; month: string; title: string; word: string; summary: string;
  writer: "claude" | "template"; items: ForecastItem[]; prev: string; next: string;
}

export interface ForecastYear {
  view: "year"; tradition: Tradition; start: string; end: string; title: string; word: string; summary: string;
  writer: "claude" | "template"; items: ForecastItem[]; axis: string[]; return_ascendant: string;
  year: number; prev: number; next: number;
}

export interface GuideEntry {
  id: string; g: string; name: string; vedic: string; keys: string; rules: string; body: string; yours: string;
  in_chart?: boolean;
}

export interface GuideResponse {
  tradition: Tradition; planets: GuideEntry[]; houses: GuideEntry[]; note: string | null;
  house_system: string; zodiac: string;
}
