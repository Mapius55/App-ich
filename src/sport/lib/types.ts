// Linie: the data model. Everything the person enters lives in one document (SportDoc) that is kept
// on the device and, with an account, mirrored to the server. What comes from the training platform
// (ExtData) is read-only here.

/** A local calendar day, "YYYY-MM-DD". */
export type Day = string;

export type Category = "wasser" | "kraft" | "ausdauer" | "anderes";
export type Moment = "morgen" | "mittag" | "nachmittag" | "abend";
export type Priority = "A" | "B" | "C";
export type PhaseKind = "grundlage" | "aufbau" | "spezifisch" | "wettkampf" | "tapering" | "erholung";
export type SessionStatus = "geplant" | "erledigt" | "ausgefallen";

/** Every entry of the document: `updatedAt` (ms) decides between two devices, `deleted` is a tombstone. */
export interface Stamped {
  id: string;
  updatedAt: number;
  deleted?: boolean;
}

/** A training the person entered herself (planned, done or both). */
export interface Session extends Stamped {
  day: Day;
  moment?: Moment;
  /** "HH:MM" */
  time?: string;
  /** key from the sport catalogue (sports.ts), e.g. "slalom-ww" */
  sport: string;
  title?: string;
  plannedMin?: number;
  doneMin?: number;
  status: SessionStatus;
  /** 1–10 */
  rpe?: number;
  /** 1 (schlecht) … 5 (sehr gut) */
  feeling?: number;
  distanceKm?: number;
  notes?: string;
}

export interface RaceRun {
  /** seconds, e.g. 92.41 */
  time?: number;
  /** penalty seconds (2 per touch, 50 per missed gate) */
  penalties?: number;
}

export interface RaceResult {
  rank?: number;
  runs?: RaceRun[];
  note?: string;
}

export interface Race extends Stamped {
  title: string;
  day: Day;
  endDay?: Day;
  location?: string;
  priority: Priority;
  /** boat class or format: "K1", "C1", "Kajak Cross", … */
  discipline?: string;
  goal?: string;
  result?: RaceResult;
  notes?: string;
}

export interface Phase extends Stamped {
  title: string;
  kind: PhaseKind;
  start: Day;
  end: Day;
  /** target hours per week in this phase */
  weeklyHours?: number;
  focus?: string;
}

/** A training camp or a break: a stretch of days that is not a phase. */
export interface Camp extends Stamped {
  title: string;
  kind: "lager" | "pause";
  start: Day;
  end: Day;
  location?: string;
  notes?: string;
}

/** The person's own note on an entry that comes from the training platform (id = its external id). */
export interface Mark extends Stamped {
  status?: "erledigt" | "ausgefallen";
  rpe?: number;
  feeling?: number;
  note?: string;
}

export interface Profile {
  name?: string;
  discipline?: string;
  /** usual hours per week, used where no phase sets a target */
  weeklyHours?: number;
  seasonGoal?: string;
  updatedAt: number;
}

export interface SportDoc {
  v: 1;
  profile: Profile;
  sessions: Session[];
  races: Race[];
  phases: Phase[];
  camps: Camp[];
  marks: Mark[];
}

export const emptyDoc = (): SportDoc => ({ v: 1, profile: { updatedAt: 0 }, sessions: [], races: [], phases: [], camps: [], marks: [] });

// ---------- read-only: what the account knows from the training platform ----------

/** A completed training or race (public.nolio_trainings). */
export interface ExtDone {
  id: string;
  kind: "training" | "competition";
  day: Day;
  startedAt: string | null;
  sportName: string | null;
  title: string | null;
  minutes: number | null;
  distanceKm: number | null;
  load: number | null;
  rpe: number | null;
  feeling: number | null;
  /** connector slug: polar, garmin, manual, … */
  source: string | null;
  device: string | null;
  /** measurements stay with the platform (Strava/WHOOP rows): only day and sport are known */
  restricted: boolean;
  /** the planned entry it fulfils */
  plannedId: string | null;
}

/** A training or race the coach planned (public.events, source 'nolio'). */
export interface ExtPlanned {
  /** the platform's id (ptrn_… / pcmp_…) */
  id: string;
  kind: "training" | "competition";
  day: Day;
  time: string | null;
  moment: Moment | null;
  title: string;
  minutes: number | null;
  distanceKm: number | null;
  description: string | null;
  location: string | null;
}

/** One day of recovery data (public.whoop_days). */
export interface ExtRecovery {
  day: Day;
  recovery: number | null;
  hrvMs: number | null;
  restingHr: number | null;
  sleepMin: number | null;
  strain: number | null;
}

export interface ExtData {
  done: ExtDone[];
  planned: ExtPlanned[];
  recovery: ExtRecovery[];
  /** when this device last read it (ms) */
  fetchedAt: number;
  /** when the server last fetched from the training platform (ISO), null = never or unknown */
  lastSyncAt: string | null;
}

export const emptyExt = (): ExtData => ({ done: [], planned: [], recovery: [], fetchedAt: 0, lastSyncAt: null });

// ---------- what the screens show: own and external entries in one shape ----------

export type EntryStatus = "geplant" | "erledigt" | "ausgefallen" | "offen";

export interface Entry {
  key: string;
  origin: "eigen" | "nolio";
  day: Day;
  moment: Moment | null;
  time: string | null;
  sportKey: string;
  sportLabel: string;
  category: Category;
  title: string;
  plannedMin: number | null;
  doneMin: number | null;
  /** offen = planned for a past day and neither done nor crossed out */
  status: EntryStatus;
  load: number | null;
  rpe: number | null;
  feeling: number | null;
  distanceKm: number | null;
  description: string | null;
  notes: string | null;
  isRace: boolean;
  restricted: boolean;
  source: string | null;
  device: string | null;
  /** own session id (origin "eigen") */
  sessionId?: string;
  /** external ids (origin "nolio") */
  plannedId?: string;
  doneId?: string;
}
