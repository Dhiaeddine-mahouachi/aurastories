// AuraStories — progressive enhancement. Every page works without this file.
(() => {
  "use strict";
  const d = document, root = d.documentElement;
  root.classList.add("js");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const saveData = navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ""));

  // Header: solid after scrolling past the top; hide on scroll down, show on scroll up.
  const header = d.querySelector(".site-header");
  if (header) {
    let last = 0;
    const onScroll = () => {
      const y = scrollY;
      header.classList.toggle("is-solid", y > 40);
      header.classList.toggle("is-hidden", y > 400 && y > last && !header.querySelector("details[open]"));
      last = y;
    };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }

  // Close open <details> popovers on outside click / Escape.
  d.addEventListener("click", (e) => d.querySelectorAll(".site-header details[open]").forEach((el) => { if (!el.contains(e.target)) el.removeAttribute("open"); }));
  d.addEventListener("keydown", (e) => { if (e.key === "Escape") d.querySelectorAll(".site-header details[open]").forEach((el) => { el.removeAttribute("open"); el.querySelector("summary")?.focus(); }); });

  // Keep only the non-sensitive registration role when switching language.
  const role = new URLSearchParams(location.search).get("role");
  if (location.pathname.endsWith("/register") && ["creator","business"].includes(role)) {
    d.querySelectorAll(".lang a[hreflang]").forEach(a => {a.search = "?role=" + role;});
  }
  const menu = header?.querySelector(".mobile-menu");
  menu?.addEventListener("keydown", e => {
    if (!menu.open || e.key !== "Tab") return;
    const links = menu.querySelectorAll("summary,a");
    const first = links[0], last = links[links.length-1];
    if (e.shiftKey && d.activeElement===first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && d.activeElement===last) { e.preventDefault(); first.focus(); }
  });
  // Poster-first ambient playback. No video URL is requested until there is permission to play.
  const hero = d.querySelector(".hero");
  const heroVideo = d.querySelector('video[data-autoplay="hero"]');
  const toggle = d.querySelector("[data-video-toggle]");
  const loaded = new WeakSet(), visible = new Map();
  const getPreference=()=>{try{return localStorage.getItem("as:video")}catch{return null}};
  const preference=value=>{try{if(value)localStorage.setItem("as:video",value);else localStorage.removeItem("as:video")}catch{}};
  let manual=false;
  const prepare=video=>{
    if(loaded.has(video))return;
    loaded.add(video);
    for(const source of video.querySelectorAll("source[data-src]"))source.src=source.dataset.src;
    video.load();
  };
  const play=video=>{prepare(video);return video.play().catch(()=>{});};
  const setToggle=paused=>{if(toggle){toggle.setAttribute("aria-pressed",String(paused));toggle.setAttribute("aria-label",paused?toggle.dataset.labelPlay:toggle.dataset.labelPause);}};
  if(hero)requestAnimationFrame(()=>hero.classList.add("hero-in"));
  const ambient=[...d.querySelectorAll("video[data-autoplay]")];
  const allowed=video=>!d.hidden&&visible.get(video)&&!d.getElementById("vision-film")?.open&&(video===heroVideo?(manual||(!hero?.classList.contains("has-editorial-art")&&!reduced.matches&&!saveData&&getPreference()!=="paused")):!reduced.matches&&!saveData);
  const reconcile=()=>ambient.forEach(video=>{if(allowed(video))play(video);else video.pause();});
  if(heroVideo){
    if(matchMedia("(orientation: portrait) and (max-width: 900px)").matches&&heroVideo.dataset.posterPortrait)heroVideo.poster=heroVideo.dataset.posterPortrait;
    const bar=hero?.querySelector("progress");
    const sync=()=>{if(bar){bar.hidden=!(Number.isFinite(heroVideo.duration)&&heroVideo.duration>0);if(!bar.hidden){bar.max=heroVideo.duration;bar.value=heroVideo.currentTime;}}};
    ["durationchange","timeupdate","seeked"].forEach(event=>heroVideo.addEventListener(event,sync));sync();
    heroVideo.addEventListener("playing",()=>{hero?.classList.add("hero-playing");setToggle(false);});
    heroVideo.addEventListener("pause",()=>{hero?.classList.remove("hero-playing");setToggle(true);});
    heroVideo.addEventListener("error",()=>{hero?.classList.remove("hero-playing");setToggle(true);});
    setToggle(true);
    toggle?.addEventListener("click",()=>{if(heroVideo.paused){manual=true;preference(null);visible.set(heroVideo,true);reconcile();}else{manual=false;preference("paused");heroVideo.pause();}});
  }
  if("IntersectionObserver" in window){
    const io=new IntersectionObserver(entries=>{entries.forEach(e=>visible.set(e.target,e.isIntersecting&&e.intersectionRatio>=.2));reconcile();},{threshold:[0,.2]});
    ambient.forEach(v=>io.observe(v));
  }else if(heroVideo){visible.set(heroVideo,true);reconcile();}
  reduced.addEventListener?.("change",reconcile);
  d.addEventListener("visibilitychange",()=>{if(d.hidden)d.getElementById("vision-film")?.querySelector("video")?.pause();reconcile();});

  // A swipe is optional: gallery navigation remains usable with buttons and keyboard.
  for(const gallery of d.querySelectorAll("[data-gallery]")){
    const track=gallery.querySelector("[data-gallery-track]"),cards=[...track.querySelectorAll(".story")];
    const prev=gallery.querySelector("[data-gallery-prev]"),next=gallery.querySelector("[data-gallery-next]"),controls=gallery.querySelector(".gallery-controls");
    if(!controls||!prev||!next)continue;
    const rtl=()=>getComputedStyle(track).direction==="rtl";
    let index=0;
    const sync=()=>{
      const r=track.getBoundingClientRect(),visible=cards.map((card,i)=>({i,r:card.getBoundingClientRect()})).filter(x=>x.r.right>r.left+2&&x.r.left<r.right-2);
      if(visible.length)index=visible[0].i;
      const first=cards[0].getBoundingClientRect(),last=cards[cards.length-1].getBoundingClientRect();
      prev.disabled=rtl()?first.right<=r.right+2:first.left>=r.left-2;
      next.disabled=rtl()?last.left>=r.left-2:last.right<=r.right+2;
      const range=visible.length?visible[0].i+1+(visible.length>1?"–"+(visible.at(-1).i+1):""):"1";
      const status=gallery.querySelector("[data-gallery-status]"),label=range+" / "+cards.length;
      if(status.textContent!==label)status.textContent=label;
    };
    const move=delta=>{
      const r=track.getBoundingClientRect(),target=cards[Math.max(0,Math.min(cards.length-1,index+delta))].getBoundingClientRect();
      track.scrollBy({left:rtl()?target.right-r.right:target.left-r.left,behavior:reduced.matches?"instant":"smooth"});
    };
    prev.addEventListener("click",()=>move(-1));next.addEventListener("click",()=>move(1));
    track.addEventListener("scroll",sync,{passive:true});window.addEventListener("resize",sync,{passive:true});
    controls.hidden=false;sync();
  }

  // Reveal on scroll.
  const reveals = d.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window) {
    const ro = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); ro.unobserve(e.target); } }), { threshold: 0.2 });
    reveals.forEach((el) => ro.observe(el));
    // Flow chain lights up as the steps scroll by.
    const flow = d.querySelectorAll(".flow li"), steps = d.querySelectorAll(".steps-grid .step");
    if (flow.length && steps.length) {
      const fo = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { const i = [...steps].indexOf(e.target); flow.forEach((f, j) => f.classList.toggle("is-lit", j <= Math.min(flow.length - 1, i))); } }), { threshold: 0.6 });
      steps.forEach((s) => fo.observe(s));
    }
  } else reveals.forEach((el) => el.classList.add("is-in"));

  // Vision film dialog.
  let opener;
  const film = d.getElementById("vision-film");
  d.querySelectorAll("[data-open-film]").forEach((a) => a.addEventListener("click", (e) => {
    if (!film || typeof film.showModal !== "function") return;
    e.preventDefault(); opener=a; film.showModal(); reconcile(); film.querySelector("video")?.play().catch(() => {});
  }));
  film?.addEventListener("close", () => {
    film.querySelector("video")?.pause();
    opener?.focus({preventScroll:true});
    reconcile();
  });
  film?.addEventListener("click", (e) => { if (e.target === film) film.close(); });

  // Accessible tabs (Creator Kit showcase). Re-bindable after Studio re-renders.
  window.ASTabs = (scope) => scope.querySelectorAll("[data-studio]").forEach((ui) => {
    const tabs = [...ui.querySelectorAll('[role="tab"]')];
    const select = (t, focus) => {
      tabs.forEach((x) => { const on = x === t; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; ui.querySelector("#" + x.getAttribute("aria-controls")).hidden = !on; });
      if (focus) t.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(t));
      t.addEventListener("keydown", (e) => {
        const dir = root.dir === "rtl" ? -1 : 1;
        const k = { ArrowRight: i + dir, ArrowLeft: i - dir, Home: 0, End: tabs.length - 1 }[e.key];
        if (k !== undefined) { e.preventDefault(); select(tabs[(k + tabs.length) % tabs.length], true); }
      });
    });
  });
  window.ASTabs(d);

  // ---------- Application forms: validation, draft persistence, submission ----------
  d.querySelectorAll("form[data-apply]").forEach((form) => {
    const type = form.dataset.apply, key = `as:draft:${type}`;
    const msg = (k) => form.dataset["msg" + k.charAt(0).toUpperCase() + k.slice(1)] || form.dataset[`msg${k}`] || "";
    const alertBox = form.querySelector(".form-alert"), status = form.querySelector(".draft-status"), clearBtn = form.querySelector("[data-clear-draft]");
    const serialize = () => {
      const o = {};
      for (const el of form.elements) {
        if (!el.name || el.name === "company_fax" || el.type === "hidden") continue;
        if (el.type === "checkbox") { if (el.name === "consentData" || el.name === "consentContact") o[el.name] = el.checked; else { o[el.name] = o[el.name] || []; if (el.checked) o[el.name].push(el.value); } }
        else o[el.name] = el.value;
      }
      return o;
    };
    const restore = (o) => {
      for (const el of form.elements) {
        if (!el.name || !(el.name in o)) continue;
        if (el.type === "checkbox") el.checked = Array.isArray(o[el.name]) ? o[el.name].includes(el.value) : !!o[el.name];
        else el.value = o[el.name];
      }
    };
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      if (saved && Date.now() - saved.t < 30 * 864e5) { restore(saved.data); status.textContent = msg("restored"); clearBtn.hidden = false; }
    } catch { /* ignore */ }
    let timer;
    form.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const data = serialize(); delete data.consentData;
        try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), data })); status.textContent = msg("saved"); clearBtn.hidden = false; } catch { /* storage full or disabled */ }
      }, 500);
    });
    clearBtn?.addEventListener("click", () => { localStorage.removeItem(key); form.reset(); status.textContent = ""; clearBtn.hidden = true; });

    const showErrors = (errs) => {
      form.querySelectorAll("[data-field]").forEach((f) => { f.removeAttribute("data-invalid"); const e = f.querySelector(".err"); if (e) { e.hidden = true; e.textContent = ""; } f.querySelectorAll("input,select,textarea").forEach((i) => i.removeAttribute("aria-invalid")); });
      const names = Object.keys(errs);
      names.forEach((n) => {
        const f = form.querySelector(`[data-field="${CSS.escape(n)}"]`); if (!f) return;
        f.setAttribute("data-invalid", ""); const e = f.querySelector(".err"); if (e) { e.textContent = msg(errs[n]) || msg("invalid"); e.hidden = false; }
        f.querySelectorAll("input,select,textarea").forEach((i) => i.setAttribute("aria-invalid", "true"));
      });
      if (names.length) {
        alertBox.textContent = msg("summary"); alertBox.hidden = false;
        const first = form.querySelector(`[data-field="${CSS.escape(names[0])}"] :is(input,select,textarea)`);
        first?.focus({ preventScroll: true }); first?.closest("[data-field]")?.scrollIntoView({ block: "center", behavior: reduced.matches ? "auto" : "smooth" });
      } else alertBox.hidden = true;
    };
    const clientCheck = (data) => {
      const errs = {};
      form.querySelectorAll("[required]").forEach((el) => {
        if (el.type === "checkbox") { if (!el.checked) errs[el.name] = "required"; }
        else if (!el.value.trim()) errs[el.name] = "required";
        else if (el.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.value.trim())) errs[el.name] = "invalid_email";
      });
      form.querySelectorAll('input[type="url"]').forEach((el) => { if (el.value.trim() && !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(el.value.trim())) errs[el.name] = "invalid_url"; });
      form.querySelectorAll("fieldset.chips[data-field]").forEach((fs) => { if (fs.querySelector(".req") && !fs.querySelector("input:checked")) errs[fs.dataset.field] = "required"; });
      const story = form.querySelector('textarea[name="story"][required]'); if (story && story.value.trim() && story.value.trim().length < 40) errs.story = "too_short";
      const msgEl = form.querySelector('textarea[name="message"][required]'); if (msgEl && msgEl.value.trim() && msgEl.value.trim().length < 20) errs.message = "too_short";
      return errs;
    };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = serialize();
      const errs = clientCheck(data);
      showErrors(errs);
      if (Object.keys(errs).length) return;
      const btn = form.querySelector('button[type="submit"]'), label = btn.innerHTML;
      btn.disabled = true; btn.textContent = msg("submitting");
      try {
        const body = { ...data, locale: form.dataset.locale, company_fax: form.elements.company_fax.value };
        const ts = form.querySelector('[name="cf-turnstile-response"]'); if (ts) body["cf-turnstile-response"] = ts.value;
        const r = await fetch(form.action, { method: "POST", headers: { "content-type": "application/json", accept: "application/json" }, body: JSON.stringify(body) });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.ok) {
          localStorage.removeItem(key);
          const prefix = form.dataset.locale === "en" ? "" : `/${form.dataset.locale}`;
          location.assign(`${prefix}/apply/thanks?ref=${encodeURIComponent(j.ref)}`);
          return;
        }
        if (r.status === 422 && j.details) showErrors(j.details);
        else { alertBox.textContent = j.error || msg("network"); alertBox.hidden = false; alertBox.focus?.(); }
      } catch {
        alertBox.textContent = msg("network"); alertBox.hidden = false;
      }
      btn.disabled = false; btn.innerHTML = label;
    });
  });
})();

// Keep native navigation forms usable after AJAX draft saves and file downloads.
document.querySelectorAll(".market form").forEach(form=>{
  form.addEventListener("submit",event=>{
    if(form.method.toLowerCase()==="get"||form.hasAttribute("data-onboarding")||form.target==="_blank"||["export","exportPlan","printPlan"].includes(event.submitter?.value))return;
    if(form.getAttribute("aria-busy")==="true"){event.preventDefault();return;}
    // Other enhanced handlers may cancel the submit; never leave their form stuck busy.
    queueMicrotask(()=>{
      if(event.defaultPrevented)return;
      form.setAttribute("aria-busy","true");
      const status=document.createElement("span");
      status.className="market-submit-status";
      status.setAttribute("role","status");
      status.textContent=event.submitter?.value==="generate"?document.body.dataset.writing:document.body.dataset.working;
      form.append(status);
      window.addEventListener("pageshow",()=>{form.removeAttribute("aria-busy");status.remove();},{once:true});
    });
  });
});

(() => {
  for(const area of document.querySelectorAll("[data-comparison]")){
    const control=area.querySelector("[data-comparison-control]"),input=control?.querySelector("input"),images=area.querySelector(".comparison-images");
    if(!input||!images)continue;
    const render=()=>images.style.setProperty("--reveal",input.value+"%");
    input.addEventListener("input",render);render();area.classList.add("comparison-enhanced");control.hidden=false;
  }
})();

// The directory viewer opens only by a deliberate click. No clips are fetched
// until selected; posters remain the default for data saver and reduced motion.
(()=>{const viewer=document.querySelector("[data-reel-viewer]");if(!viewer||typeof viewer.showModal!=="function")return;
 const video=viewer.querySelector("[data-reel-video]"),title=viewer.querySelector("[data-reel-title]"),full=viewer.querySelector("[data-reel-full]"),prev=viewer.querySelector("[data-reel-prev]"),next=viewer.querySelector("[data-reel-next]"),close=viewer.querySelector("[data-reel-close]");
 let links=[],index=0,origin=null,position=0;
 const stop=()=>{video.pause();video.removeAttribute("src");video.querySelectorAll("track").forEach(t=>t.remove());video.load();};
 const show=i=>{stop();index=i;const a=links[i];if(!a)return;title.textContent=a.dataset.title;full.href=a.href;video.poster=a.dataset.poster;video.src=a.dataset.video;if(a.dataset.captions){const track=document.createElement("track");track.kind="captions";track.label="Captions";track.src=a.dataset.captions;video.append(track);}prev.disabled=i===0;next.disabled=i===links.length-1;};
 document.querySelectorAll("[data-reels]").forEach(rail=>rail.addEventListener("click",e=>{const a=e.target.closest("[data-reel]");if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();origin=a;position=window.scrollY;links=[...rail.querySelectorAll("[data-reel]")];show(links.indexOf(a));viewer.showModal();close.focus();}));
 close.addEventListener("click",()=>viewer.close());prev.addEventListener("click",()=>show(index-1));next.addEventListener("click",()=>show(index+1));
 viewer.addEventListener("close",()=>{stop();origin?.focus({preventScroll:true});window.scrollTo({top:position,behavior:"instant"});origin=null;});
 document.addEventListener("visibilitychange",()=>{if(document.hidden)video.pause();});
})();
