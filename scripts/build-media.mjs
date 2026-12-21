#!/usr/bin/env node
// Reproducible media pipeline: media-src/*.mp4 (licensed originals, not committed)
// → graded, compressed, web-ready files in public/media + src/media-manifest.json.
// Every output lists the source IDs (with license evidence) it was derived from.
// Usage: node scripts/build-media.mjs [--only=hero,stills]
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, statSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public/media");
const SRC = JSON.parse(readFileSync(join(ROOT, "media/sources.json"), "utf8")).sources;
const byId = Object.fromEntries(SRC.map((s) => [s.sourceId.replace("mixkit-", ""), s]));
const only = (process.argv.find((a) => a.startsWith("--only=")) || "").slice(7).split(",").filter(Boolean);
const want = (k) => !only.length || only.includes(k);

// One unified, warm documentary grade so stock clips from different shoots feel like one film.
const GRADE = "eq=contrast=1.06:saturation=0.8:gamma=0.98,colorbalance=rs=0.04:gs=0.01:bs=-0.05:rm=0.02:bm=-0.03,vignette=PI/5";
const NEUTRALIZE = new Set(["44062", "44069", "44071", "44074", "44075"]); // magenta studio light → muted

const ff = (args) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: "inherit" });
const probe = (f) => JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=width,height", "-of", "json", f]).toString());
const file = (id) => join(ROOT, byId[id].localFile);
const size = (p) => statSync(p).size;

/** Filter for one beat: trim → fill WxH (with horizontal focus 0..1) → grade. */
function beatFilter(i, id, start, dur, W, H, focusX = 0.5) {
  const extra = NEUTRALIZE.has(id) ? "hue=s=0.5," : "";
  return `[${i}:v]trim=start=${start}:duration=${dur},setpts=PTS-STARTPTS,fps=24,` +
    `scale=w='if(gt(a,${W}/${H}),-2,${W})':h='if(gt(a,${W}/${H}),${H},-2)',` +
    `crop=${W}:${H}:'(iw-${W})*${focusX}':'(ih-${H})/2',setsar=1,${extra}${GRADE},format=yuv420p[v${i}]`;
}

/** Concatenate beats with cross-fades. beats: [id, start, focusX?] */
function sequence(name, beats, { W, H, beat, fade }) {
  const inputs = beats.flatMap(([id]) => ["-i", file(id)]);
  const parts = beats.map(([id, start, fx], i) => beatFilter(i, id, start, beat, W, H, fx ?? 0.5));
  let last = "v0", t = beat - fade;
  for (let i = 1; i < beats.length; i++) {
    const out = i === beats.length - 1 ? "vout" : `x${i}`;
    parts.push(`[${last}][v${i}]xfade=transition=fade:duration=${fade}:offset=${t.toFixed(3)}[${out}]`);
    last = out; t += beat - fade;
  }
  if (beats.length === 1) parts.push(`[v0]null[vout]`);
  const filter = parts.join(";");
  const mp4 = join(OUT, `${name}.mp4`), webm = join(OUT, `${name}.webm`);
  ff([...inputs, "-filter_complex", filter, "-map", "[vout]", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", W >= 1600 ? "25" : "26", "-profile:v", "high", "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4]);
  ff(["-i", mp4, "-an", "-c:v", "libvpx-vp9", "-crf", "37", "-b:v", "0", "-row-mt", "1", "-deadline", "good", "-cpu-used", "4", webm]);
  const duration = Number(probe(mp4).format.duration);
  return { mp4: `/media/${name}.mp4`, webm: `/media/${name}.webm`, duration: Math.round(duration * 10) / 10, bytes: { mp4: size(mp4), webm: size(webm) }, sources: beats.map(([id]) => `mixkit-${id}`) };
}

/** Still frame → webp + jpg at two widths. */
function still(name, id, at, { W = 1600, H = 900, focusX = 0.5 } = {}) {
  const extra = NEUTRALIZE.has(id) ? "hue=s=0.5," : "";
  const vf = `scale=w='if(gt(a,${W}/${H}),-2,${W})':h='if(gt(a,${W}/${H}),${H},-2)',crop=${W}:${H}:'(iw-${W})*${focusX}':'(ih-${H})/2',${extra}${GRADE}`;
  const png = join(OUT, "stills", `${name}.png`);
  ff(["-ss", String(at), "-i", file(id), "-frames:v", "1", "-vf", vf, png]);
  const webp = join(OUT, "stills", `${name}.webp`), jpg = join(OUT, "stills", `${name}.jpg`);
  execFileSync("convert", [png, "-quality", "78", "-define", "webp:method=6", webp]);
  execFileSync("convert", [png, "-strip", "-interlace", "Plane", "-quality", "80", jpg]);
  execFileSync("rm", [png]);
  return { webp: `/media/stills/${name}.webp`, jpg: `/media/stills/${name}.jpg`, width: W, height: H, bytes: { webp: size(webp), jpg: size(jpg) }, sources: [`mixkit-${id}`] };
}

mkdirSync(join(OUT, "stills"), { recursive: true });
const manifestPath = join(ROOT, "src/media-manifest.json");
const prev = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : { assets: [] };
const assets = new Map(prev.assets.map((a) => [a.id, a]));
const base = { kind: "image", origin: "stock", publicApproved: true, license: "Mixkit Stock Video Free License", attributionRequired: false, optimization: "graded; webp q78 + progressive jpg q80" };
const put = (a) => assets.set(a.id, a);

if (want("hero")) {
  const L = sequence("hero-landscape", [["42568", 0.6], ["1973", 3], ["43055", 4.5, 0.65], ["49646", 5], ["1512", 9], ["44074", 7], ["40014", 1.5]], { W: 1600, H: 900, beat: 2.6, fade: 0.4 });
  const P = sequence("hero-portrait", [["42568", 0.6, 0.45], ["1973", 3, 0.5], ["34408", 3], ["43055", 4.5, 0.7], ["49646", 5, 0.62], ["43242", 2], ["40014", 1.5, 0.42]], { W: 720, H: 1280, beat: 2.6, fade: 0.4 });
  execFileSync("rm", ["-f", join(OUT, "hero-portrait.webm")]);
  const pl = still("hero-poster", "42568", 0.7);
  const pp = still("hero-poster-portrait", "42568", 0.7, { W: 720, H: 1280, focusX: 0.45 });
  put({ id: "hero", kind: "video", origin: "stock", publicApproved: true, alt: "Documentary montage: a baker at work, a potter's hands, a chef, a filmmaker, an interview camera, a video editor and a ceramic artist.", width: 1600, height: 900, duration: L.duration,
    files: { mp4: L.mp4, webm: L.webm, mp4Portrait: P.mp4, posterWebp: pl.webp, posterJpg: pl.jpg, posterPortraitWebp: pp.webp },
    bytes: { ...L.bytes, mp4Portrait: P.bytes.mp4 }, sources: [...new Set([...L.sources, ...P.sources])], placements: ["home.hero"], license: base.license, attributionRequired: false, optimization: "1600×900 H.264 CRF25 + VP9 CRF37; 720×1280 portrait H.264; no audio" });
}

if (want("vision")) {
  const V = sequence("vision-film", [["42568", 0.5], ["42466", 1], ["1973", 2], ["4175", 3], ["43055", 3], ["43233", 1], ["49646", 3], ["41281", 1], ["2378", 2], ["1512", 6], ["44069", 6], ["44071", 8], ["40014", 1], ["1974", 2]], { W: 1280, H: 720, beat: 4, fade: 0.5 });
  const po = still("vision-poster", "1973", 6);
  put({ id: "vision", kind: "video", origin: "stock", publicApproved: true, alt: "AuraStories vision concept film: businesses at work, creators filming, and a story taking shape.", width: 1280, height: 720, duration: V.duration,
    files: { mp4: V.mp4, webm: V.webm, posterWebp: po.webp, posterJpg: po.jpg, vtt: "/media/vision-film.en.vtt" }, bytes: V.bytes, sources: V.sources, placements: ["home.vision-dialog", "mission"], license: base.license, attributionRequired: false,
    optimization: "1280×720 H.264 CRF26 + VP9; captions as WebVTT (en/tr/ar/fr); silent — licensed music pending", concept: true });
}

if (want("montages")) {
  const B = sequence("montage-business", [["42467", 1], ["1974", 2], ["4175", 3], ["4678", 3], ["43233", 1]], { W: 1280, H: 720, beat: 2.8, fade: 0.5 });
  const C = sequence("montage-creator", [["41281", 1], ["2378", 2], ["49646", 4], ["44069", 8], ["44075", 6]], { W: 1280, H: 720, beat: 2.8, fade: 0.5 });
  const bp = still("montage-business-poster", "42467", 1.2), cp = still("montage-creator-poster", "41281", 1.5);
  put({ id: "montage-business", kind: "video", origin: "stock", publicApproved: true, alt: "Hands kneading dough, a pottery wheel, a glass artisan, a grill, a barber at work.", width: 1280, height: 720, duration: B.duration, files: { mp4: B.mp4, webm: B.webm, posterWebp: bp.webp, posterJpg: bp.jpg }, bytes: B.bytes, sources: B.sources, placements: ["home.campaign", "businesses"], license: base.license, attributionRequired: false, optimization: "1280×720 H.264 + VP9; no audio" });
  put({ id: "montage-creator", kind: "video", origin: "stock", publicApproved: true, alt: "A creator mounting a camera on a tripod, a lens focusing, a filmmaker with a film camera, a creator filming on set, an editor at work.", width: 1280, height: 720, duration: C.duration, files: { mp4: C.mp4, webm: C.webm, posterWebp: cp.webp, posterJpg: cp.jpg }, bytes: C.bytes, sources: C.sources, placements: ["home.creators", "creators"], license: base.license, attributionRequired: false, optimization: "1280×720 H.264 + VP9; no audio" });
}

if (want("stills")) {
  const S = [
    ["still-baker", "42568", 3.5, "A baker in an apron working flour at the bench.", {}],
    ["still-potter-hands", "1973", 6, "Clay rising between a potter's hands on the wheel.", {}],
    ["still-potter", "40014", 3, "A ceramic artist in a red sweater shaping clay in her workshop.", { W: 1200, H: 1500, focusX: 0.42 }],
    ["still-chef", "43055", 6, "A chef's hands finely chopping garlic.", {}],
    ["still-glass", "4175", 7, "An artisan shaping glass in a flame.", {}],
    ["still-filmmaker", "49646", 8, "A young filmmaker looking through a vintage film camera.", { W: 1200, H: 1500, focusX: 0.62 }],
    ["still-tripod", "41281", 4, "A creator mounting a camera on a tripod.", {}],
    ["still-interview", "1512", 10, "A professional video camera recording an interview.", {}],
    ["still-editor", "44071", 10, "A creator editing footage at a computer.", {}],
    ["still-barber", "43233", 5, "A barber finishing a client's haircut.", { W: 1200, H: 1500, focusX: 0.35 }],
    ["still-lens", "2378", 6, "Close-up of a cinema lens focus ring.", {}],
    ["still-photographer", "34408", 7, "A photographer checking a shot on a DSLR screen outdoors.", { W: 1080, H: 1350 }],
    ["still-dough", "42466", 3, "Experienced hands forming dough on a floured table.", {}],
  ];
  for (const [id, src, at, alt, o] of S) {
    const r = still(id, src, at, o);
    put({ id, ...base, alt, width: r.width, height: r.height, files: { webp: r.webp, jpg: r.jpg }, bytes: r.bytes, sources: r.sources, placements: [] });
  }
  // Social preview image (1200×630) from the potter's hands.
  ff(["-ss", "6", "-i", file("1973"), "-frames:v", "1", "-vf", `scale=1200:-2,crop=1200:630,${GRADE}`, join(ROOT, "public/og-src.png")]);
}

// Original generated illustrative artwork — never an actual participant or project.
if (want("generated")) {
  const source=SRC.find(s=>s.sourceId==="monipix-hero-20261222");
  if (!source?.commercialUse) throw new Error("Generated artwork is not commercially approved");
  const input=join(ROOT,source.localFile);
  if (existsSync(input)) {
    if(createHash("sha256").update(readFileSync(input)).digest("hex")!==source.sourceSha256)throw new Error("Generated source checksum mismatch");
    const dimensions=probe(input).streams[0], webp=join(OUT,"stills","aura-editorial-hero.webp"), jpg=join(OUT,"stills","aura-editorial-hero.jpg");
    execFileSync("convert",[input,"-strip","-quality","82","-define","webp:method=6",webp]);
    execFileSync("convert",[input,"-strip","-interlace","Plane","-quality","78",jpg]);
    put({id:"aura-editorial-hero",kind:"image",origin:"generated",publicApproved:true,alt:"AI-generated illustration: filmmaker recording a ceramic artist shaping a pot in warm window light.",width:dimensions.width,height:dimensions.height,files:{webp:"/media/stills/aura-editorial-hero.webp",jpg:"/media/stills/aura-editorial-hero.jpg"},bytes:{webp:size(webp),jpg:size(jpg)},sources:[source.sourceId],placements:["home.hero"],license:source.license,attributionRequired:false,optimization:"Native aspect ratio, stripped metadata, WebP q82 + progressive JPEG q78; original illustration, not a real project."});
  } else if(!assets.has("aura-editorial-hero"))throw new Error("Missing approved generated source");
}

const used = new Set([...assets.values()].flatMap((a) => a.sources));
const manifest = { generated: new Date().toISOString(), policy: "Only assets with verified commercial licences and publicApproved=true are referenced by public pages.", sources: SRC.filter((s) => used.has(s.sourceId)), assets: [...assets.values()].sort((a, b) => a.id.localeCompare(b.id)) };
writeFileSync(manifestPath, JSON.stringify(manifest, null, 1) + "\n");
console.log(`manifest: ${manifest.assets.length} assets from ${manifest.sources.length} licensed sources`);
