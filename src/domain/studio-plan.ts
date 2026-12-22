import { ApiError } from "../lib/http";

export const LANGUAGES = ["English","Arabic","Turkish","French"] as const;
export const FRAMING = ["Wide","Medium","Close-up","Extreme close-up","Over-the-shoulder","Detail"] as const;
export const LIGHTING = ["Natural","Soft window","Golden hour","Low-key","High-key","Practical lights"] as const;
export const MOVEMENT = ["Static","Pan","Tilt","Push in","Tracking","Handheld"] as const;
export const MOOD = ["Documentary","Warm","Dramatic","Dreamlike","Minimal","Energetic"] as const;
export const SCENE_FIELDS = ["id","title","seconds","action","dialogue","voiceover","framing","movement","lighting","reference"] as const;
export type Scene = {id:string;title:string;seconds:number;action:string;dialogue:string;voiceover:string;framing:string;movement:string;lighting:string;reference:string};
export type StudioPlan = {schema:"studio.v1";language:string;audience:string;platform:string;objective:string;tone:string;constraints:string;mood:string;palette:string;sourceText:string;scenes:Scene[]};
export const sceneRefs = ["","still-potter-hands","still-baker","still-editor","still-filmmaker","still-lens","still-interview","still-glass"] as const;
function bad(message:string):never {throw new ApiError(422,message)}
function safeText(v:unknown, max:number, required=false, preserve=false):string {
  if(typeof v!=="string"||v.length>max||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v)|| (required&&!v.trim())) bad("Check your creative brief and scene fields.");
  return preserve?v:v.trim();
}
function choice(v:unknown, values:readonly string[]):string {
  if(typeof v!=="string"||!values.includes(v)) bad("Choose a supported option.");
  return v;
}
export function parseScene(v:unknown):Scene {
  if(!v||typeof v!=="object") bad("Scene data is missing.");
  const s=v as Record<string,unknown>;
  const id=safeText(s.id,64,true);
  if(!/^[a-zA-Z0-9-]{1,64}$/.test(id)) bad("Invalid scene identifier.");
  if(typeof s.seconds!=="number" || !Number.isInteger(s.seconds)||s.seconds<1||s.seconds>600) bad("Scene duration must be a whole number from 1 to 600 seconds.");
  return {id,title:safeText(s.title,120,true),seconds:s.seconds,action:safeText(s.action,1200),dialogue:safeText(s.dialogue,1000),voiceover:safeText(s.voiceover,1000),framing:choice(s.framing,FRAMING),movement:choice(s.movement,MOVEMENT),lighting:choice(s.lighting,LIGHTING),reference:choice(s.reference,sceneRefs)};
}
export function parsePlan(v:unknown):StudioPlan {
  if(!v||typeof v!=="object") bad("Production plan is missing.");
  const p=v as Record<string,unknown>;
  if(p.schema!=="studio.v1"||!Array.isArray(p.scenes)||p.scenes.length<1||p.scenes.length>20) bad("Add between 1 and 20 scenes.");
  const scenes=p.scenes.map(parseScene);
  if(new Set(scenes.map(s=>s.id)).size!==scenes.length) bad("Duplicate scenes. Refresh and try again.");
  if(scenes.reduce((a,s)=>a+s.seconds,0)>3600) bad("The total duration cannot exceed 60 minutes.");
  const plan:StudioPlan={schema:"studio.v1",language:choice(p.language,LANGUAGES),audience:safeText(p.audience,300),platform:safeText(p.platform,300),objective:safeText(p.objective,300),tone:safeText(p.tone,300),constraints:safeText(p.constraints,1500),mood:choice(p.mood,MOOD),palette:safeText(p.palette,300),sourceText:safeText(p.sourceText,10000,false,true),scenes};
  if(JSON.stringify(plan).length>50000) bad("Make the production plan shorter, then save again.");
  return plan;
}
export function planFromForm(f:FormData):StudioPlan {
  const columns=Object.fromEntries(SCENE_FIELDS.map(k=>[k,f.getAll("scene_"+k)]));
  const ids=columns.id!;
  if(SCENE_FIELDS.some(k=>columns[k]!.length!==ids.length)) bad("Scene fields are inconsistent.");
  const scenes=ids.map((_,i)=>Object.fromEntries(SCENE_FIELDS.map(k=>[k,k==="seconds"?Number(columns[k]![i]):columns[k]![i]])));
  return parsePlan({schema:"studio.v1",language:f.get("plan_language"),audience:f.get("plan_audience"),platform:f.get("plan_platform"),objective:f.get("plan_objective"),tone:f.get("plan_tone"),constraints:f.get("plan_constraints"),mood:f.get("plan_mood"),palette:f.get("plan_palette"),sourceText:f.get("plan_sourceText"),scenes});
}
export function loadPlan(json:string|undefined|null):StudioPlan|null {
  if(!json)return null;
  try{return parsePlan(JSON.parse(json));}catch{return null}
}
export function emptyScene(id:string=crypto.randomUUID()):Scene {return {id,title:"",seconds:5,action:"",dialogue:"",voiceover:"",framing:"Wide",movement:"Static",lighting:"Natural",reference:""}}
export function newPlan(sourceText=""):StudioPlan {return {schema:"studio.v1",language:"English",audience:"",platform:"",objective:"",tone:"",constraints:"",mood:"Documentary",palette:"",sourceText,scenes:[emptyScene()]}}
export function duration(p:StudioPlan) {return p.scenes.reduce((sum,s)=>sum+s.seconds,0)}
export function formatTime(seconds:number) {return Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0")}
export function planText(p:StudioPlan) {
  const direction=[["Language",p.language],["Audience",p.audience],["Platform",p.platform],["Objective",p.objective],["Tone",p.tone],["Constraints",p.constraints],["Mood",p.mood],["Palette",p.palette]].filter(([,v])=>v).map(([k,v])=>k+": "+v).join("\n");
  let elapsed=0;
  const scenes=p.scenes.map((s,i)=>{const start=elapsed;elapsed+=s.seconds;return [`Scene ${i+1} · ${formatTime(start)}–${formatTime(elapsed)} · ${s.title}`,`Framing: ${s.framing} · Movement: ${s.movement} · Lighting: ${s.lighting}`,s.reference?"Reference: "+s.reference:"",s.action?"Action: "+s.action:"",s.dialogue?"Dialogue: "+s.dialogue:"",s.voiceover?"Voiceover: "+s.voiceover:""].filter(Boolean).join("\n")}).join("\n\n");
  return ["Creative direction\n"+direction,p.sourceText?"Source notes\n"+p.sourceText:"",`Scenes · ${formatTime(elapsed)}`,scenes].filter(Boolean).join("\n\n");
}
