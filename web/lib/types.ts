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
