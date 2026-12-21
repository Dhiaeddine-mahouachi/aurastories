import { html, raw, type SafeHtml } from "../lib/html";
import { FRAMING, LIGHTING, MOVEMENT, MOOD, LANGUAGES, sceneRefs, emptyScene, duration, formatTime, planText, type StudioPlan, type Scene } from "../domain/studio-plan";
import { picture, media } from "../media";

const locales = {
 en:["Visual storyboard","Save and share plan","Add scene","Move earlier","Move later","Remove scene","Scene title","Seconds","Action","Dialogue","Voiceover","Framing","Camera movement","Lighting","Visual reference","No reference","Creative brief","Audience","Platform","Objective","Tone","Constraints","Mood","Palette notes","Original story / source notes","Language","Total duration","Print / save PDF","Download plan","Generate scene alternative","Private alternative","Accept alternative","Discard alternative","Save changes before regenerating or exporting.","Licensed reference images, not actual project footage.","The original text is preserved below when you convert an older story.","Scenes"],
 ar:["لوحة المشاهد","احفظ وشارك الخطة","أضف مشهدًا","انقل للأعلى","انقل للأسفل","احذف المشهد","عنوان المشهد","ثوانٍ","الحركة","الحوار","التعليق الصوتي","حجم اللقطة","حركة الكاميرا","الإضاءة","مرجع بصري","بدون مرجع","الموجز الإبداعي","الجمهور","المنصة","الهدف","النبرة","القيود","الأجواء","ملاحظات الألوان","القصة الأصلية / ملاحظات المصدر","اللغة","المدة الكلية","طباعة / حفظ PDF","تنزيل الخطة","أنشئ بديلًا للمشهد","بديل خاص","اقبل البديل","احذف البديل","احفظ التعديلات قبل التوليد أو التصدير.","صور مرجعية مرخصة، ليست لقطات من المشروع.","يُحفظ النص الأصلي أدناه عند تحويل قصة قديمة.","المشاهد"],
 tr:["Görsel storyboard","Planı kaydet ve paylaş","Sahne ekle","Önceye taşı","Sonraya taşı","Sahneyi kaldır","Sahne başlığı","Saniye","Aksiyon","Diyalog","Seslendirme","Kadraj","Kamera hareketi","Işık","Görsel referans","Referans yok","Yaratıcı özet","Hedef kitle","Platform","Amaç","Ton","Kısıtlar","Atmosfer","Renk notları","Orijinal hikâye / kaynak notları","Dil","Toplam süre","Yazdır / PDF kaydet","Planı indir","Sahne alternatifi üret","Özel alternatif","Alternatifi kabul et","Alternatifi sil","Üretmeden veya dışa aktarmadan önce kaydedin.","Lisanslı referans görselleri, proje çekimleri değildir.","Eski hikâyeyi dönüştürürken orijinal metin aşağıda korunur.","Sahneler"],
 fr:["Storyboard visuel","Enregistrer et partager le plan","Ajouter une scène","Déplacer avant","Déplacer après","Supprimer la scène","Titre de scène","Secondes","Action","Dialogue","Voix off","Cadrage","Mouvement de caméra","Éclairage","Référence visuelle","Sans référence","Brief créatif","Public","Plateforme","Objectif","Ton","Contraintes","Ambiance","Notes de palette","Récit original / notes sources","Langue","Durée totale","Imprimer / enregistrer en PDF","Télécharger le plan","Générer une alternative","Alternative privée","Accepter l’alternative","Écarter l’alternative","Enregistrez avant de générer ou d’exporter.","Images de référence sous licence, pas des images du projet.","Le texte original est conservé lors de la conversion.","Scènes"],
} as const;
type Lang=keyof typeof locales;
const languageLocale=(language:string):Lang=>language==="Arabic"?"ar":language==="Turkish"?"tr":language==="French"?"fr":"en";
const t=(locale:string)=>locales[(locale in locales?locale:"en") as Lang];
const opt=(name:string, label:string, options:readonly string[], value:string, reference=false)=>html`<label>${label}<select name="${name}"${reference?raw(" data-reference"):""}>${options.map(x=>html`<option value="${x}"${x===value?raw(" selected"):""}>${reference?(x?(media(x)?.alt||x):"—"):x}</option>`)}</select></label>`;
const edit=(name:string,label:string,value:string,max:number,area=false,required=false)=>html`<label>${label}${area?html`<textarea dir="auto" name="${name}" maxlength="${max}" rows="3"${required?raw(" required"):""}>${value}</textarea>`:html`<input dir="auto" name="${name}" value="${value}" maxlength="${max}"${required?raw(" required"):""}>`}</label>`;
function sceneCard(s:Scene, locale:string) {
  const l=t(locale);
  return html`<section class="scene-card" data-scene><div class="scene-strip"><b data-scene-number></b><span data-scene-time></span><div class="scene-order"><button type="button" data-move="-1" aria-label="${l[3]}">${l[3]}</button><button type="button" data-move="1" aria-label="${l[4]}">${l[4]}</button><button type="button" data-remove>${l[5]}</button></div></div>
  <input type="hidden" name="scene_id" value="${s.id}">
  <div class="scene-fields">${edit("scene_title",l[6],s.title,120,false,true)}<label>${l[7]}<input type="number" name="scene_seconds" min="1" max="600" step="1" required value="${s.seconds}"></label></div>
  <div class="scene-main"><div>${edit("scene_action",l[8],s.action,1200,true)}${edit("scene_dialogue",l[9],s.dialogue,1000,true)}${edit("scene_voiceover",l[10],s.voiceover,1000,true)}</div>
  <div>${opt("scene_framing",l[11],FRAMING,s.framing)}${opt("scene_movement",l[12],MOVEMENT,s.movement)}${opt("scene_lighting",l[13],LIGHTING,s.lighting)}${opt("scene_reference",l[14],sceneRefs,s.reference,true)}<div class="scene-reference">${sceneRefs.filter(Boolean).map(id=>html`<figure data-reference-id="${id}"${id===s.reference?"":raw(" hidden")}>${picture(id)}<figcaption>${media(id)?.alt}</figcaption></figure>`)}</div></div></div></section>`;
}
export function workbench(plan:StudioPlan, saved:boolean, keys:SafeHtml, locale:string, alternatives:Scene[], ai:boolean) {
  const l=t(locale);
  return html`<section class="visual-plan">
    <h3>${l[0]}</h3><p>${l[35]}</p>
    <form method="post" data-workbench>
      ${keys}
      <div class="creative-brief"><h4>${l[16]}</h4><div class="creative-grid">
      ${opt("plan_language",l[25],LANGUAGES,plan.language)}
      ${edit("plan_audience",l[17],plan.audience,300)}${edit("plan_platform",l[18],plan.platform,300)}${edit("plan_objective",l[19],plan.objective,300)}${edit("plan_tone",l[20],plan.tone,300)}${opt("plan_mood",l[22],MOOD,plan.mood)}${edit("plan_palette",l[23],plan.palette,300)}
      </div>${edit("plan_constraints",l[21],plan.constraints,1500,true)}${edit("plan_sourceText",l[24],plan.sourceText,10000,true)}</div>
      <noscript><p>JavaScript is required to add, reorder or remove scenes. Existing scene fields can still be edited and saved.</p></noscript>
      <header class="scene-heading"><h4>${l[36]}</h4><output aria-live="polite" data-total>${l[26]} · ${formatTime(duration(plan))}</output></header>
      <p class="fine">${l[34]}</p><div data-scenes>${plan.scenes.map(s=>sceneCard(s,locale))}</div>
      <template data-scene-template>${sceneCard(emptyScene("new"),locale)}</template>
      <div class="cta-row"><button type="button" data-add-scene>${l[2]}</button><button class="btn btn-accent" name="op" value="savePlan">${l[1]}</button></div>
    </form>
    ${saved?html`<section class="scene-tools"><p>${l[33]}</p><form method="post">${keys}<button class="btn btn-accent btn-sm" name="op" value="exportPlan">${l[28]}</button><button class="btn btn-ghost-light btn-sm" name="op" value="printPlan" formtarget="_blank">${l[27]}</button></form>
    ${ai?plan.scenes.map((s,i)=>{const alt=alternatives.find(a=>a.id===s.id);return html`<section class="scene-alternative"><h4>${i+1} · ${s.title}</h4>
      ${alt?html`<div class="comparison"><div><h5>${s.title}</h5><p dir="auto">${s.action}</p><p dir="auto">${s.dialogue}</p><p dir="auto">${s.voiceover}</p></div><div><h5>${l[30]} · ${alt.title}</h5><p dir="auto">${alt.action}</p><p dir="auto">${alt.dialogue}</p><p dir="auto">${alt.voiceover}</p></div></div>`:""}
      <p class="fine">AI generation sends the selected scene and creative direction to the configured story provider. It uses your existing quota.</p><form method="post">${keys}<input type="hidden" name="scene_id" value="${s.id}">
      ${alt?html`<button name="op" class="btn btn-accent btn-sm" value="acceptScene">${l[31]}</button><button name="op" class="btn btn-ghost-light btn-sm" value="discardScene">${l[32]}</button>`:html`<button name="op" class="btn btn-accent btn-sm" value="regenerateScene">${l[29]}</button>`}</form></section>`;}):""}</section>`:""}
  </section>`;
}
export function printablePlan(plan:StudioPlan, detail:Record<string,string>,revision:string) {
  const locale=languageLocale(plan.language),l=t(locale);
  let start=0;
  return "<!doctype html>"+html`<html lang="${locale}" dir="${locale==="ar"?"rtl":"ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${detail.title||"AuraStories"} · ${l[0]}</title><link rel="stylesheet" href="/assets/aura.css"></head><body class="plan-print"><main>
  <div class="print-controls"><button type="button" data-print-plan class="btn btn-accent">${l[27]}</button></div><p class="eyebrow">AuraStories · ${revision}</p><h1 dir="auto">${detail.title}</h1><p>${l[26]} · ${formatTime(duration(plan))}</p>
  <section><h2>${l[16]}</h2><p dir="auto">${detail.brief}</p><dl><dt>Deliverables</dt><dd dir="auto">${detail.deliverables}</dd><dt>Deadline (UTC)</dt><dd>${detail.due}</dd><dt>Rights</dt><dd dir="auto">${detail.rights}</dd></dl></section>
  <section><h2>${l[36]}</h2>${plan.scenes.map((s,i)=>{const from=start;start+=s.seconds;return html`<article><h3>${i+1} · ${s.title}</h3><p><b>${formatTime(from)}–${formatTime(start)}</b> · ${s.framing} · ${s.movement} · ${s.lighting}</p>${s.reference?picture(s.reference):""}<p dir="auto">${s.action}</p><p dir="auto">${l[9]}: ${s.dialogue}</p><p dir="auto">${l[10]}: ${s.voiceover}</p></article>`})}</section>
  <section><h2>${l[16]} / ${l[24]}</h2><dl>${[[l[25],plan.language],[l[17],plan.audience],[l[18],plan.platform],[l[19],plan.objective],[l[20],plan.tone],[l[21],plan.constraints],[l[22],plan.mood],[l[23],plan.palette]].filter(([,v])=>v).map(([k,v])=>html`<dt>${k}</dt><dd dir="auto">${v}</dd>`)}</dl><pre dir="auto">${plan.sourceText}</pre></section>
  </main><script src="/assets/workbench.js" defer></script></body></html>`.value;
}
