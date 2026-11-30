// Shared by client and server: what each scenario is, who you talk to, what you fill in,
// how the live meter reads, and how the final score maps to an outcome.
import { z } from "zod";

export type FaceKind = "papa" | "mummy" | "boss" | "rex" | "dev" | "maya";
export type Expression = "neutral" | "happy" | "laughing" | "angry" | "shocked" | "sad" | "suspicious";
export const EXPRESSIONS: Expression[] = ["neutral", "happy", "laughing", "angry", "shocked", "sad", "suspicious"];

export interface Character {
  id: string;
  name: string;
  /** How they appear in the fake incoming-call screen. */
  contactName: string;
  title: string;
  face: FaceKind;
  difficulty?: string;
  blurb: string;
  /** ms of silence before the user's turn is committed. Lower = interrupts faster. */
  endpointingMs: number;
  /** Env var holding an optional TTS voice id. */
  voiceEnv: string;
}

export interface FieldDef {
  key: string;
  label: string;
  placeholder: string;
  maxLength: number;
  required?: boolean;
  multiline?: boolean;
  presets?: string[];
  /** Renders as one-tap toggle buttons instead of a text box. */
  options?: { value: string; label: string }[];
  defaultValue?: string;
}

const CHILD_FIELD: FieldDef = {
  key: "child",
  label: "Papa will call you",
  placeholder: "",
  maxLength: 10,
  required: true,
  options: [
    { value: "beta", label: "👦 Beta" },
    { value: "beti", label: "👧 Beti" },
  ],
  defaultValue: "beta",
};

export interface Outcome {
  min: number; // score threshold (inclusive)
  label: string;
  emoji: string;
  color: string;
}

export interface LanguageOption {
  id: string;
  label: string;
  /** BCP-47 tag for Speko routing. */
  code: string;
  /** How the character should speak. */
  speech: string;
}

export interface Scenario {
  id: "love-marriage" | "startup" | "raise" | "interview";
  emoji: string;
  title: string;
  hook: string;
  tagline: string;
  scene: "living-room" | "office" | "video-call";
  accent: string;
  characters: Character[];
  sidekick?: { name: string; face: FaceKind };
  fields: FieldDef[];
  languages: LanguageOption[];
  meter: { label: string; start: number; lowEmoji: string; highEmoji: string; unit: "bp" | "percent" };
  outcomes: Outcome[]; // highest threshold first
  shareVerb: string;
}

const PAPA: Character = {
  id: "papa",
  name: "Papa",
  contactName: "Papa ❤️",
  title: "Retired bank manager, full-time drama king",
  face: "papa",
  blurb: "Loves you. Will not say it. Has Sharma ji on speed dial.",
  endpointingMs: 450,
  voiceEnv: "VOICE_PAPA",
};

const HINGLISH: LanguageOption = {
  id: "hinglish",
  label: "Hinglish",
  code: "hi",
  speech:
    "natural Hinglish, the way urban Indian families actually talk: mostly Hindi with English words mixed in. Write Hindi words in Devanagari script and English words in English script so the voice pronounces both correctly",
};
const ENGLISH_IN: LanguageOption = {
  id: "english",
  label: "English (Indian)",
  code: "en-IN",
  speech: "Indian English with occasional Hindi words like 'beta', 'arre', 'haan'",
};
const GLOBAL_LANGS: LanguageOption[] = [
  { id: "en", label: "English", code: "en", speech: "English" },
  HINGLISH,
  { id: "es", label: "Español", code: "es", speech: "Spanish" },
  { id: "fr", label: "Français", code: "fr", speech: "French" },
  { id: "de", label: "Deutsch", code: "de", speech: "German" },
  { id: "pt", label: "Português", code: "pt-BR", speech: "Brazilian Portuguese" },
];

const PARENT_OUTCOMES: Outcome[] = [
  { min: 8.5, label: "Blessing granted", emoji: "🙏", color: "#16a34a" },
  { min: 7, label: "Bring them for chai", emoji: "☕", color: "#65a30d" },
  { min: 4, label: "Go to your room", emoji: "🚪", color: "#ea580c" },
  { min: 0, label: "Disowned", emoji: "🩴", color: "#dc2626" },
];

export const SCENARIOS: Scenario[] = [
  {
    id: "love-marriage",
    emoji: "💍",
    title: "Convince Papa for your love marriage",
    hook: "Harder than any FAANG interview.",
    tagline: "You have 4 minutes. Papa has 40 years of objections.",
    scene: "living-room",
    accent: "#f43f5e",
    characters: [PAPA],
    sidekick: { name: "Mummy", face: "mummy" },
    fields: [
      CHILD_FIELD,
      { key: "partner", label: "Who do you want to marry?", placeholder: "e.g. Priya, Rahul", maxLength: 40, required: true },
      {
        key: "partnerGender",
        label: "They are a",
        placeholder: "",
        maxLength: 10,
        required: true,
        options: [
          { value: "ladki", label: "👩 Ladki" },
          { value: "ladka", label: "👨 Ladka" },
        ],
        defaultValue: "ladki",
      },
      {
        key: "partnerJob",
        label: "What do they do?",
        placeholder: "e.g. UX designer, startup founder, DJ",
        maxLength: 60,
        presets: ["Software engineer", "Startup founder", "Influencer", "Musician", "Doctor", "Still figuring it out"],
      },
      { key: "howMet", label: "How did you meet? (optional)", placeholder: "e.g. college, Hinge, office", maxLength: 60 },
    ],
    languages: [HINGLISH, ENGLISH_IN],
    meter: { label: "Papa's BP", start: 45, lowEmoji: "🌋", highEmoji: "😌", unit: "bp" },
    outcomes: PARENT_OUTCOMES,
    shareVerb: "tried to convince Papa for a love marriage",
  },
  {
    id: "startup",
    emoji: "🚀",
    title: "Tell Papa you're quitting your job for a startup",
    hook: "Sharma ji's son just got promoted.",
    tagline: "Pitch your startup to the toughest investor alive.",
    scene: "living-room",
    accent: "#8b5cf6",
    characters: [PAPA],
    sidekick: { name: "Mummy", face: "mummy" },
    fields: [
      CHILD_FIELD,
      { key: "currentJob", label: "Your current job", placeholder: "e.g. SDE-2 at an MNC", maxLength: 60, required: true },
      {
        key: "idea",
        label: "Your startup idea",
        placeholder: "e.g. Uber for chai, AI for astrologers",
        maxLength: 120,
        required: true,
        presets: ["AI for astrologers", "Uber for chai", "Dating app for engineers", "Crypto for grandparents"],
      },
    ],
    languages: [HINGLISH, ENGLISH_IN],
    meter: { label: "Papa's BP", start: 45, lowEmoji: "🌋", highEmoji: "😌", unit: "bp" },
    outcomes: [
      { min: 8.5, label: "Papa is your first investor", emoji: "💸", color: "#16a34a" },
      { min: 7, label: "6 months, then back to job", emoji: "⏳", color: "#65a30d" },
      { min: 4, label: "Sharma ji will hear about this", emoji: "📞", color: "#ea580c" },
      { min: 0, label: "Disowned", emoji: "🩴", color: "#dc2626" },
    ],
    shareVerb: "told Papa they're quitting their job for a startup",
  },
  {
    id: "raise",
    emoji: "💰",
    title: "Ask your boss for a raise",
    hook: "“We're like a family here.”",
    tagline: "Your boss has no budget, infinite jargon, and a pizza party plan.",
    scene: "office",
    accent: "#f59e0b",
    characters: [
      {
        id: "brad",
        name: "Brad",
        contactName: "Brad (Manager) 📅",
        title: "Senior Director of Synergy",
        face: "boss",
        blurb: "Budget freeze. Let's circle back. Have you tried passion?",
        endpointingMs: 450,
        voiceEnv: "VOICE_BOSS",
      },
    ],
    fields: [
      { key: "role", label: "Your role", placeholder: "e.g. Backend Engineer", maxLength: 60, required: true },
      {
        key: "ask",
        label: "How much are you asking for?",
        placeholder: "e.g. 20%",
        maxLength: 20,
        required: true,
        presets: ["10%", "20%", "30%", "50% (bold)"],
      },
      { key: "win", label: "Your biggest win this year (optional)", placeholder: "e.g. cut AWS bill by 30%", maxLength: 120 },
    ],
    languages: GLOBAL_LANGS,
    meter: { label: "Raise chances", start: 30, lowEmoji: "🍕", highEmoji: "💰", unit: "percent" },
    outcomes: [
      { min: 8.5, label: "Raise + promotion", emoji: "🚀", color: "#16a34a" },
      { min: 7, label: "Raise approved", emoji: "💰", color: "#65a30d" },
      { min: 4, label: "Pizza party instead", emoji: "🍕", color: "#ea580c" },
      { min: 0, label: "Let's circle back next year", emoji: "📦", color: "#dc2626" },
    ],
    shareVerb: "asked their boss for a raise",
  },
  {
    id: "interview",
    emoji: "🎯",
    title: "Survive the job interview",
    hook: "Most people don't make it past 3 minutes.",
    tagline: "Name any job. Pick your interviewer. Get your verdict.",
    scene: "video-call",
    accent: "#22c55e",
    characters: [
      {
        id: "rex",
        name: "Rex",
        contactName: "Rex (Founder) 💀",
        title: "Ruthless Founder",
        face: "rex",
        difficulty: "Brutal",
        blurb: "Impatient. Interrupts rambling. Tests your conviction.",
        endpointingMs: 300,
        voiceEnv: "VOICE_FOUNDER",
      },
      {
        id: "dev",
        name: "Dev",
        contactName: "Dev (Bar Raiser) 🔥",
        title: "Big Tech Bar Raiser",
        face: "dev",
        difficulty: "Hard",
        blurb: "Structured, skeptical, wants to know what YOU did.",
        endpointingMs: 450,
        voiceEnv: "VOICE_BARRAISER",
      },
      {
        id: "maya",
        name: "Maya",
        contactName: "Maya (Recruiter) 😊",
        title: "Friendly Talent Partner",
        face: "maya",
        difficulty: "Warm-up",
        blurb: "Kind, encouraging, still takes notes on everything.",
        endpointingMs: 700,
        voiceEnv: "VOICE_FRIENDLY",
      },
    ],
    fields: [
      {
        key: "role",
        label: "What job are you interviewing for?",
        placeholder: "e.g. Data Scientist",
        maxLength: 80,
        required: true,
        presets: ["Software Engineer", "Product Manager", "Data Scientist", "Growth Marketer", "Founding Engineer"],
      },
      { key: "company", label: "Company (optional)", placeholder: "Google, a startup…", maxLength: 60 },
      {
        key: "jobDescription",
        label: "Paste the job post (optional)",
        placeholder: "The interviewer will ask about it",
        maxLength: 4000,
        multiline: true,
      },
    ],
    languages: GLOBAL_LANGS,
    meter: { label: "Interviewer's patience", start: 60, lowEmoji: "😤", highEmoji: "🤝", unit: "percent" },
    outcomes: [
      { min: 8.5, label: "Strong Hire", emoji: "🏆", color: "#16a34a" },
      { min: 7, label: "Hire", emoji: "✅", color: "#65a30d" },
      { min: 4, label: "No Hire", emoji: "😬", color: "#ea580c" },
      { min: 0, label: "Strong No Hire", emoji: "💀", color: "#dc2626" },
    ],
    shareVerb: "survived an AI job interview",
  },
];

export type ScenarioId = Scenario["id"];

export function getScenario(id: string): Scenario | undefined {
  return SCENARIOS.find((s) => s.id === id);
}

export function outcomeFor(scenario: Scenario, score: number): Outcome {
  return scenario.outcomes.find((o) => score >= o.min) ?? scenario.outcomes[scenario.outcomes.length - 1];
}

/** Meter value (0-100, higher = going well for you) rendered for display. */
export function formatMeter(scenario: Scenario, value: number): string {
  if (scenario.meter.unit === "bp") {
    const sys = Math.round(200 - value * 0.8);
    const dia = Math.round(130 - value * 0.5);
    return `${sys}/${dia}`;
  }
  return `${Math.round(value)}%`;
}

export const startRequestSchema = z.object({
  scenario: z.enum(["love-marriage", "startup", "raise", "interview"]),
  character: z.string().max(20),
  language: z.string().max(20),
  name: z.string().trim().max(40).optional().default(""),
  fields: z.record(z.string(), z.string().trim().max(4000)).default({}),
});
export type StartRequest = z.infer<typeof startRequestSchema>;

/** Validates scenario-specific choices. Returns an error message or null. */
export function validateStart(req: StartRequest): string | null {
  const s = getScenario(req.scenario);
  if (!s) return "Unknown scenario";
  if (!s.characters.some((c) => c.id === req.character)) return "Unknown character";
  if (!s.languages.some((l) => l.id === req.language)) return "Unsupported language";
  for (const f of s.fields) {
    const v = req.fields[f.key] ?? f.defaultValue ?? "";
    if (f.options && !f.options.some((o) => o.value === v)) return `Please choose: ${f.label}`;
    if (f.required && v.trim().length < 2) return `Please fill in: ${f.label}`;
    if (v.length > f.maxLength) return `Too long: ${f.label}`;
  }
  return null;
}

export interface Scorecard {
  id: string;
  createdAt: string;
  scenario: ScenarioId;
  character: string;
  language: string;
  name: string;
  /** Short context line, e.g. "wants to marry Priya (DJ)". */
  context: string;
  score: number;
  outcome: Outcome;
  headline: string;
  characterQuote: string;
  bestMoment: { quote: string; why: string };
  worstMoment: { quote: string; why: string };
  strengths: string[];
  improvements: string[];
  raisePercent?: number;
  durationSeconds: number;
  turns: number;
  pipeline: { providers: string[]; medianResponseMs: number | null };
}

/** What the live reaction endpoint returns after each user turn. */
export const reactionSchema = z.object({
  expression: z.enum(["neutral", "happy", "laughing", "angry", "shocked", "sad", "suspicious"]),
  sidekickExpression: z.enum(["neutral", "happy", "laughing", "angry", "shocked", "sad", "suspicious"]).optional(),
  vibe: z.coerce.number().min(-3).max(3),
  aside: z.string().max(90).optional().default(""),
});
export type Reaction = z.infer<typeof reactionSchema>;
