// Creator Kit engine (directive §39–40). Deterministic template engine: the
// always-available fallback when no AI provider is configured or reachable.
// Rules: never invent founder quotes, history or claims. Anything that must
// come from the real business is emitted as a [bracketed prompt] to capture on set.

export const KIT_SCHEMA_VERSION = "kit.v1";
export const INDUSTRIES = ["cafe", "restaurant", "bakery", "barber", "artisan", "retail", "fashion", "other"] as const;
export const LEVELS = ["beginner", "intermediate", "professional"] as const;
export const PLATFORMS = ["reels", "tiktok", "shorts", "youtube"] as const;
export const OBJECTIVES = ["visibility", "story", "launch", "hiring", "tourism"] as const;
export const GEAR = ["smartphone", "gimbal", "mirrorless", "cinema", "mic", "lights", "drone"] as const;
export const DURATIONS = [30, 45, 60, 90] as const;

export type Industry = (typeof INDUSTRIES)[number];
export type Level = (typeof LEVELS)[number];
export type Platform = (typeof PLATFORMS)[number];

export interface Brief {
  businessName: string;
  industry: Industry;
  city: string;
  whatTheyDo: string;          // business-provided description (treated as data)
  uniqueness?: string;
  audience?: string;
  objective: (typeof OBJECTIVES)[number];
  creatorLevel: Level;
  equipment: (typeof GEAR)[number][];
  platform: Platform;
  durationSec: (typeof DURATIONS)[number];
  language: "en" | "tr" | "ar" | "fr";
  filmingMinutes?: number;
}

export interface Scene {
  n: number; title: string; objective: string; seconds: number;
  shot: string; angle: string; movement: string; framing: string; lens: string;
  lighting: string; audio: string; dialogue: string; onScreenText: string;
  checklist: string[]; referenceFrame: string;
}

export interface CreatorKit {
  schema: typeof KIT_SCHEMA_VERSION;
  generator: { engine: "template"; version: string };
  summary: { title: string; business: string; city: string; logline: string };
  objectives: string[]; audience: string; concept: string; angle: string; emotion: string;
  format: { platform: Platform; aspect: string; resolution: string; fps: string }; durationSec: number;
  hooks: string[]; script: { scene: number; voiceover: string; onScreen: string }[]; voiceover: string;
  interviewQuestions: string[]; storyboard: Scene[];
  shotList: { id: string; scene: number; description: string; type: "a-roll" | "b-roll" | "detail"; priority: "must" | "nice" }[];
  equipment: string[]; lighting: string[]; audio: string[]; locations: string[];
  schedule: { at: string; task: string }[]; productionChecklist: string[];
  editing: { instructions: string[]; pacing: string; color: string; transitions: string[] };
  subtitles: { language: string; note: string }[]; adaptations: string[];
  music: { style: string; licensing: string[] };
  publishing: { platform: string; steps: string[] }[]; captions: string[]; ctas: string[];
  deliverables: string[]; approvals: string[]; quality: string[];
  placeholders: string[]; // facts that must be confirmed by the business before publishing
  warnings: string[];
}

interface Motif { place: string; hook: string; craft: string[]; detail: string; result: string; ambient: string; morning: string }
const MOTIFS: Record<Industry, Motif> = {
  cafe: { place: "café counter and seating", hook: "Extreme close-up: espresso dripping into a cup, steam rising", craft: ["grinding the beans", "pulling the shot", "pouring milk"], detail: "hands tamping the coffee", result: "a regular receiving their cup and smiling", ambient: "grinder, cups, low conversation", morning: "unlocking the door and switching on the machine" },
  restaurant: { place: "kitchen pass and dining room", hook: "Flame bursts under a pan, slow motion if available", craft: ["preparing fresh ingredients", "cooking at the stove", "plating the signature dish"], detail: "the chef's hands finishing a plate", result: "a table sharing the dish", ambient: "sizzling pans, kitchen calls, cutlery", morning: "the first delivery of fresh produce" },
  bakery: { place: "workbench, oven and shop window", hook: "Flour falling through morning light onto the bench", craft: ["kneading dough", "shaping loaves", "pulling trays from the oven"], detail: "a crust cracking as bread is broken", result: "the first customer of the day leaving with warm bread", ambient: "oven door, paper bags, the bell on the door", morning: "lights coming on before sunrise" },
  barber: { place: "chair, mirror and tool station", hook: "Clippers buzz to life in close-up, blade catching the light", craft: ["preparing the tools", "the precision cut", "the final detail with a razor"], detail: "comb and scissors moving together", result: "the client seeing the result in the mirror", ambient: "clippers, scissors, music on the shop radio", morning: "sweeping the floor and turning the sign" },
  artisan: { place: "workshop bench", hook: "Macro shot of raw material transforming under the maker's hands", craft: ["preparing the material", "the key making technique", "finishing the piece"], detail: "fingers shaping the smallest detail", result: "the finished piece in natural light", ambient: "tools on material, the workshop room tone", morning: "opening the workshop shutters" },
  retail: { place: "shop floor, shelves and doorway", hook: "The shop door opens from inside as the street wakes up", craft: ["arranging products", "helping a customer choose", "wrapping a purchase"], detail: "the owner's hands on a signature product", result: "a customer walking out with their purchase", ambient: "door bell, paper, street outside", morning: "raising the shutter" },
  fashion: { place: "cutting table and fitting area", hook: "Scissors glide through fabric in a single motion", craft: ["measuring", "cutting the pattern", "sewing the final seam"], detail: "a needle passing through fabric", result: "the garment being tried on", ambient: "scissors, sewing machine, fabric rustle", morning: "unrolling fabric on the table" },
  other: { place: "the main workspace", hook: "Close-up of the most characteristic action of the work", craft: ["getting ready", "the core work", "the finishing touch"], detail: "hands doing the work", result: "the moment a customer receives the result", ambient: "the natural sound of the work", morning: "opening for the day" },
};

const OBJECTIVE_TEXT: Record<Brief["objective"], { goal: string; cta: string }> = {
  visibility: { goal: "Help new local customers discover the business and know where to find it", cta: "Visit {name} in {city}" },
  story: { goal: "Share the founder's story and values in their own words", cta: "Follow {name} to see more of the story" },
  launch: { goal: "Introduce a new product or service with context and craft", cta: "Ask {name} about what's new" },
  hiring: { goal: "Show the team culture to attract people who want to work there", cta: "Interested in joining {name}? Get in touch" },
  tourism: { goal: "Make the business a place visitors to {city} want to find", cta: "Add {name} to your {city} list" },
};

const PLATFORM_SPEC: Record<Platform, { aspect: string; name: string; maxCaption: number }> = {
  reels: { aspect: "9:16 vertical", name: "Instagram Reels", maxCaption: 2200 },
  tiktok: { aspect: "9:16 vertical", name: "TikTok", maxCaption: 2200 },
  shorts: { aspect: "9:16 vertical", name: "YouTube Shorts", maxCaption: 100 },
  youtube: { aspect: "16:9 horizontal", name: "YouTube", maxCaption: 5000 },
};

const LANG_NAME = { en: "English", tr: "Turkish", ar: "Arabic", fr: "French" } as const;

const clip = (s: string | undefined, n: number) => (s || "").replace(/\s+/g, " ").trim().slice(0, n);
const fill = (t: string, b: Brief) => t.replaceAll("{name}", b.businessName).replaceAll("{city}", b.city);

function gearProfile(b: Brief) {
  const has = (g: (typeof GEAR)[number]) => b.equipment.includes(g);
  const camera = has("cinema") ? "cinema" : has("mirrorless") ? "mirrorless" : "smartphone";
  const stabilized = has("gimbal");
  const lvl = b.creatorLevel;
  const vertical = PLATFORM_SPEC[b.platform].aspect.startsWith("9:16");
  const resolution = camera === "smartphone" ? (vertical ? "1080×1920 (shoot 4K if available)" : "3840×2160 or 1920×1080") : vertical ? "Shoot 4K 16:9 and crop to 1080×1920, or rotate the camera" : "3840×2160";
  const fps = lvl === "beginner" ? "30 fps (60 fps for slow-motion details)" : "24/25 fps for narrative; 50/60 fps for details you will slow down";
  const movement = (pro: string, simple: string) => (lvl === "beginner" && !stabilized ? simple : lvl === "professional" || stabilized ? pro : simple);
  const lens = (wide: boolean) =>
    camera === "smartphone" ? (wide ? "Main 1× lens (avoid ultra-wide distortion on faces)" : "2×/telephoto lens, or move closer with 1×") : wide ? "24–35mm" : camera === "cinema" ? "50–85mm, shallow depth of field" : "50mm or 85mm";
  return { camera, stabilized, resolution, fps, movement, lens, vertical };
}

function secondsFor(total: number): number[] {
  const w = [0.1, 0.12, 0.2, 0.25, 0.2, 0.13];
  const raw = w.map((x) => Math.max(2, Math.round(x * total)));
  raw[3]! += total - raw.reduce((a, c) => a + c, 0);
  return raw;
}

export function generateKit(b: Brief): CreatorKit {
  const m = MOTIFS[b.industry];
  const g = gearProfile(b);
  const spec = PLATFORM_SPEC[b.platform];
  const obj = OBJECTIVE_TEXT[b.objective];
  const secs = secondsFor(b.durationSec);
  const name = b.businessName;
  const what = clip(b.whatTheyDo, 280);
  const unique = clip(b.uniqueness, 200);
  const audience = clip(b.audience, 200) || `People in and around ${b.city} who value independent, local businesses`;
  const lightingBase = g.camera === "smartphone" && !b.equipment.includes("lights")
    ? "Use window light from the side (45°). Turn off mixed overhead lights if they flicker or turn faces green."
    : "Key light at 45° through diffusion, practical lights visible in the background for depth.";
  const audioBase = b.equipment.includes("mic") ? "Clip-on lavalier for interview; record 30 s of room tone." : "Phone within 50 cm of the speaker, away from machines; record 30 s of room tone. A €20 lavalier is the single best upgrade.";
  const tapLock = g.camera === "smartphone" ? "Tap-and-hold to lock focus and exposure before every take." : "Manual focus and exposure; shutter at double the frame rate.";

  const scene = (n: number, title: string, objective: string, shot: string, angle: string, movement: string, framing: string, wide: boolean, audio: string, dialogue: string, onScreenText: string, extra: string[]): Scene => ({
    n, title, objective, seconds: secs[n - 1]!, shot, angle, movement, framing, lens: g.lens(wide), lighting: lightingBase, audio, dialogue, onScreenText,
    checklist: [tapLock, `Hold every shot at least ${b.creatorLevel === "beginner" ? 5 : 3} seconds longer than you think`, ...extra],
    referenceFrame: `${framing} · ${angle}`,
  });

  const storyboard: Scene[] = [
    scene(1, "Hook", "Stop the scroll in the first 2 seconds with motion and texture.", m.hook, "Eye-level, very close", g.movement("Slow push-in on a gimbal", "Locked off; let the action move"), "Extreme close-up", false, `Natural sound up: ${m.ambient}`, "No dialogue — sound only.", "", ["Shoot 3 variations of the hook", "Clean the surface and lens"]),
    scene(2, "The place", `Establish ${name} and ${b.city} in one breath.`, `Exterior or doorway, then ${m.morning}`, "Wide from across the street or the room", g.movement("Slow lateral slide or reveal from behind a foreground object", "Static wide, then a second static medium"), "Wide → medium", true, "Ambient street / room tone", "Voice-over line 1.", `${name} · ${b.city}`, ["Get the sign or name in frame", "Avoid filming identifiable passers-by without consent"]),
    scene(3, "Meet the founder", "Let the founder introduce themselves in their own words.", "Seated interview, founder looking just off-camera at the interviewer", "Eye-level, three-quarter profile", "Locked off on a tripod or stable surface", "Medium close-up, eyes on the upper third line", false, audioBase, "[Founder answers: who they are and what they make — their own words, not a script]", "[Founder name] · [role]", ["Confirm name spelling and role on camera", "Sign the appearance release before recording"]),
    scene(4, "The craft", "Show the work in sequence so the viewer understands the skill.", m.craft.join(" → "), "Mix: overhead, side, and over-the-shoulder", g.movement("Gimbal follow and rack focus between hands and face", "Three static angles per action: wide, medium, close"), "Sequence: wide · medium · close", false, `Natural sound: ${m.ambient}`, "Voice-over or founder's own line about the process.", "", m.craft.map((c) => `Cover "${c}" from at least 2 angles`)),
    scene(5, "Why it matters", "The emotional centre: why they do this.", `Founder in their space; cutaway to ${m.detail}`, "Slightly low angle to give presence", g.movement("Very slow push-in during the answer", "Locked off"), "Close-up for the key answer", false, audioBase, "[Founder answers: why this matters to them — let them pause, do not interrupt]", "", ["Ask the question twice, differently", "Stay silent after answers — the best line often follows"]),
    scene(6, "The result", `End on people and a clear next step: ${fill(obj.cta, b)}.`, m.result, "Eye-level, medium", g.movement("Slow pull-back to a wide", "Static medium, then static wide"), "Medium → wide", true, "Ambient, then music swells", "Voice-over closing line.", fill(obj.cta, b), ["Only film customers who have agreed and signed a release", "Capture an end frame with space for the CTA text"]),
  ];

  const vo = [
    `In ${b.city}, there is a place called ${name}.`,
    what ? `Here, the work is simple to describe and hard to master: ${what}` : `[Describe in one line what ${name} does — confirm with the business]`,
    unique ? `What makes it different: ${unique}` : `[One line on what makes ${name} different — from the business's own brief]`,
    "Behind every business is a dream.",
    `${name}. ${fill(obj.cta, b)}.`,
  ];

  const script = [
    { scene: 1, voiceover: "", onScreen: "" },
    { scene: 2, voiceover: vo[0]!, onScreen: `${name} · ${b.city}` },
    { scene: 3, voiceover: "", onScreen: "[Founder name] · [role]" },
    { scene: 4, voiceover: vo[1]!, onScreen: "" },
    { scene: 5, voiceover: vo[2]!, onScreen: "" },
    { scene: 6, voiceover: `${vo[3]} ${vo[4]}`, onScreen: fill(obj.cta, b) },
  ];

  const shotList = storyboard.flatMap((s) => {
    const base = [{ id: `S${s.n}-A`, scene: s.n, description: s.shot, type: (s.n === 3 || s.n === 5 ? "a-roll" : "b-roll") as "a-roll" | "b-roll", priority: "must" as const }];
    const detail = { id: `S${s.n}-D`, scene: s.n, description: s.n === 4 ? `Detail: ${m.detail}` : `Detail cutaway for scene ${s.n}`, type: "detail" as const, priority: (s.n === 1 || s.n === 4 ? "must" : "nice") as "must" | "nice" };
    return [...base, detail];
  });

  const equipment = [
    g.camera === "smartphone" ? "Smartphone with at least 10 GB free storage, airplane mode on, battery > 80%" : `${g.camera === "cinema" ? "Cinema camera" : "Mirrorless/DSLR"} with two charged batteries and two formatted cards`,
    g.stabilized ? "Gimbal, balanced and charged" : "Small tripod or a stable surface for interviews",
    b.equipment.includes("mic") ? "Lavalier microphone + spare battery/adapter" : "Recommended: a lavalier microphone for interviews",
    b.equipment.includes("lights") ? "LED panel with diffusion" : "A white sheet or foam board to bounce window light",
    "Lens cloth", "Printed or saved appearance & location release forms",
    ...(b.equipment.includes("drone") ? ["Drone — only where local regulations and permits allow; never over people"] : []),
  ];

  const minutes = Math.max(60, Math.min(360, b.filmingMinutes ?? (b.creatorLevel === "professional" ? 240 : 150)));
  const slot = (p: number) => { const t = Math.round(minutes * p); return `+${Math.floor(t / 60)}h${String(t % 60).padStart(2, "0")}`; };
  const schedule = [
    { at: slot(0), task: "Arrive, meet the founder, walk the space, sign releases" },
    { at: slot(0.1), task: "Set up interview position; sound check; record room tone" },
    { at: slot(0.2), task: "Interview (scenes 3 & 5) — before the founder is tired" },
    { at: slot(0.5), task: "Craft sequence and details (scenes 1 & 4)" },
    { at: slot(0.75), task: "Exterior, place and result shots (scenes 2 & 6)" },
    { at: slot(0.9), task: "Missing-shot check against the shot list; backup footage twice" },
  ];

  const captions = [
    `${name} — ${b.city}. ${what ? clip(what, 120) : "[One-line description confirmed by the business]"} ${fill(obj.cta, b)}.`,
    `Every business has a story. This is ${name}'s. 🎬 Filmed with AuraStories.`,
  ].map((c) => c.slice(0, spec.maxCaption));

  const placeholders = [
    "Founder's name, spelling and role",
    ...(what ? [] : ["One-line description of what the business does"]),
    ...(unique ? [] : ["What makes the business different"]),
    "Address / location shown in the CTA",
    "Any year, number or claim mentioned in the voice-over",
  ];

  const kit: CreatorKit = {
    schema: KIT_SCHEMA_VERSION,
    generator: { engine: "template", version: "1.0.0" },
    summary: { title: `${name}: a ${b.durationSec}-second story`, business: name, city: b.city, logline: `A short documentary portrait of ${name} in ${b.city}, told through the founder's own words and the craft behind the work.` },
    objectives: [fill(obj.goal, b), "Give the business a story it can reuse on its own channels", "Credit the creator and build their portfolio"],
    audience,
    concept: `"Before the doors open" — follow the rhythm of ${name} from the first moment of the day to the moment a customer receives the result.`,
    angle: "Human first, product second: the founder's hands, voice and choices carry the story.",
    emotion: "Warm, quiet pride. Calm pacing, natural sound, no hype.",
    format: { platform: b.platform, aspect: spec.aspect, resolution: g.resolution, fps: g.fps },
    durationSec: b.durationSec,
    hooks: [
      `[Sound only] ${m.hook}.`,
      `Text on screen: "Most people walk past ${name}. Here's what they miss."`,
      `Founder's first line from the interview, used as a cold open — only if it is genuinely their words.`,
    ],
    script, voiceover: vo.join(" "),
    interviewQuestions: [
      "Please tell us your name and what you do here.",
      `How did ${name} begin?`,
      "What does a normal day look like for you, from the moment you arrive?",
      "Which part of the work do you enjoy most — and why?",
      "What do you want people to feel when they come here?",
      "What is something most customers don't know about your work?",
      "Who helped you get here?",
      "What do you hope the next years look like?",
    ],
    storyboard,
    shotList,
    equipment,
    lighting: [lightingBase, "Keep the light direction consistent between interview takes.", "Avoid filming with a bright window directly behind the founder."],
    audio: [audioBase, "Pause machines and music during interview answers; record them separately for the mix.", "Monitor with headphones if you have them."],
    locations: [`${m.place} at ${name}`, `Exterior / street view in ${b.city}`, "A quiet corner for the interview with a meaningful background"],
    schedule,
    productionChecklist: [
      "Agreement confirmed (compensation, deliverables, revisions, rights)",
      "Appearance releases signed by the founder and every identifiable person",
      "Location permission confirmed by the business",
      "Storage and batteries checked", "Interview questions shared with the founder in advance",
      "Shot list reviewed — all 'must' shots captured", "Footage backed up in two places before leaving",
    ],
    editing: {
      instructions: [
        "Build the edit on the interview answers first, then lay craft b-roll over them.",
        "Open on the hook within 0–2 seconds; no logo intro.",
        "Keep natural sound under the music at all times.",
        "Burn in subtitles — most viewers watch muted.",
        "End with the CTA text for at least 2 seconds.",
      ],
      pacing: b.durationSec <= 30 ? "Fast first 5 s (cuts every 0.8–1.5 s), then let one answer breathe." : "Breathe: hold key moments 2–4 s; cut on action in the craft sequence.",
      color: "Warm, natural skin tones; gentle contrast; avoid heavy filters. Match all shots to the interview.",
      transitions: ["Straight cuts by default", "Match cuts between similar hand movements", "Sound bridges: let the next scene's sound start before the picture"],
    },
    subtitles: [
      { language: LANG_NAME[b.language], note: "Primary subtitles transcribed from the actual interview audio — never paraphrased into new claims." },
      ...(["en", "tr", "ar", "fr"] as const).filter((l) => l !== b.language).slice(0, 2).map((l) => ({ language: LANG_NAME[l], note: "Translated track, reviewed by a fluent speaker before publishing." })),
    ],
    adaptations: [`${spec.aspect} master for ${spec.name}`, spec.aspect.startsWith("9:16") ? "Optional 16:9 cut for YouTube and the AuraStories story page" : "9:16 cut-down (15–30 s) for Reels/TikTok/Shorts", "Three 5–8 s teaser clips from the hook and craft scenes"],
    music: { style: "Warm, minimal instrumental: acoustic guitar, piano or soft percussion; rises in scene 6.", licensing: ["Use only music you hold a licence for (e.g. Mixkit Free License tracks or a paid library with commercial rights).", "Platform libraries (Instagram/TikTok sounds) can be used only inside that platform and may be muted for business accounts.", "Record the track title, source and licence in the AuraStories media rights record."] },
    publishing: [
      { platform: spec.name, steps: ["Upload the approved master in the platform's native aspect ratio", "Use a collaborative post (creator + business) where supported", "Paste the approved caption and tag the business and creator", "Add the location", "Record the published URL in AuraStories"] },
      { platform: "AuraStories story page", steps: ["Submit the approved master and the 16:9 version if available", "Add transcript and subtitles", "Confirm credits and rights"] },
    ],
    captions,
    ctas: [fill(obj.cta, b), `Follow ${name}`, "Discover more stories on AuraStories"],
    deliverables: [`1 × ${b.durationSec}s master (${spec.aspect})`, "Subtitle file (.srt) in the primary language", "3 × teaser clips (5–8 s)", "5 × still frames for the story page", "Project notes: music licence and releases"],
    approvals: ["Business approves the factual brief before filming", "Creator Kit version approved by AuraStories", "Business approves the final cut and facts", "Business and creator approve distribution rights", "AuraStories approves publication"],
    quality: ["Hook lands within 2 seconds", "Every claim is confirmed by the business", "Audio is clear and free of clipping", "Faces are well exposed and in focus", "Subtitles are accurate and readable on a phone", "All identifiable people have releases", "Runs within ±3 s of the target duration"],
    placeholders,
    warnings: [],
  };
  if (!what) kit.warnings.push("The brief has no description of the business yet; voice-over lines are left as prompts.");
  if (b.creatorLevel === "beginner" && b.durationSec >= 90) kit.warnings.push("A 90-second film is ambitious for a first project; consider 45–60 seconds.");
  return kit;
}

/** Structural validation for any Creator Kit (template or AI-generated) before it is stored or shown. */
export function validateKit(k: unknown): string[] {
  const errs: string[] = [];
  const o = k as Record<string, unknown>;
  if (!o || typeof o !== "object") return ["not an object"];
  if (o.schema !== KIT_SCHEMA_VERSION) errs.push("schema");
  const arrays = ["objectives", "hooks", "script", "interviewQuestions", "storyboard", "shotList", "equipment", "lighting", "audio", "locations", "schedule", "productionChecklist", "subtitles", "adaptations", "publishing", "captions", "ctas", "deliverables", "approvals", "quality", "placeholders", "warnings"];
  for (const a of arrays) if (!Array.isArray(o[a])) errs.push(a);
  for (const s of ["audience", "concept", "angle", "emotion", "voiceover"]) if (typeof o[s] !== "string" || !(o[s] as string)) errs.push(s);
  if (typeof o.durationSec !== "number") errs.push("durationSec");
  const sb = Array.isArray(o.storyboard) ? (o.storyboard as Scene[]) : [];
  if (sb.length < 3) errs.push("storyboard.length");
  sb.forEach((s, i) => { for (const f of ["title", "objective", "shot", "angle", "movement", "framing", "lighting", "audio", "dialogue"] as const) if (typeof s?.[f] !== "string") errs.push(`storyboard[${i}].${f}`); if (!Array.isArray(s?.checklist)) errs.push(`storyboard[${i}].checklist`); });
  if (typeof o.durationSec === "number" && sb.length) {
    const total = sb.reduce((a, s) => a + (s.seconds || 0), 0);
    if (Math.abs(total - (o.durationSec as number)) > 3) errs.push("storyboard.seconds≠durationSec");
  }
  if (!o.editing || typeof o.editing !== "object") errs.push("editing");
  if (!o.music || typeof o.music !== "object") errs.push("music");
  return errs;
}

/** Validate + coerce untrusted brief input (from the public Studio demo). */
export function parseBrief(input: Record<string, unknown>): { brief?: Brief; errors: Record<string, string> } {
  const e: Record<string, string> = {};
  const str = (k: string, max: number, req = false) => { const v = typeof input[k] === "string" ? (input[k] as string).replace(/[\u0000-\u001F\u007F]/g, " ").trim() : ""; if (req && !v) e[k] = "required"; if (v.length > max) e[k] = "too_long"; return v.slice(0, max); };
  const oneOf = <T extends readonly (string | number)[]>(k: string, vals: T, fallback: T[number]): T[number] => { const v = input[k]; if (v === undefined || v === "") return fallback; const found = vals.find((x) => String(x) === String(v)); if (found === undefined) { e[k] = "invalid"; return fallback; } return found; };
  const businessName = str("businessName", 80, true);
  const city = str("city", 60, true);
  const whatTheyDo = str("whatTheyDo", 400);
  const uniqueness = str("uniqueness", 240);
  const audience = str("audience", 240);
  const equipmentRaw = Array.isArray(input.equipment) ? input.equipment : [];
  const equipment = [...new Set(equipmentRaw.filter((x): x is (typeof GEAR)[number] => (GEAR as readonly unknown[]).includes(x)))];
  if (!equipment.length) equipment.push("smartphone");
  const brief: Brief = {
    businessName, city, whatTheyDo, uniqueness, audience, equipment,
    industry: oneOf("industry", INDUSTRIES, "other"),
    objective: oneOf("objective", OBJECTIVES, "visibility"),
    creatorLevel: oneOf("creatorLevel", LEVELS, "beginner"),
    platform: oneOf("platform", PLATFORMS, "reels"),
    durationSec: oneOf("durationSec", DURATIONS, 45),
    language: oneOf("language", ["en", "tr", "ar", "fr"] as const, "en"),
  };
  return Object.keys(e).length ? { errors: e } : { brief, errors: e };
}
