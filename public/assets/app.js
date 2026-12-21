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
  // Hero video: autoplay muted only when motion is allowed and data saving is off.
  const hero = d.querySelector(".hero");
  const heroVideo = d.querySelector('video[data-autoplay="hero"]');
  const toggle = d.querySelector("[data-video-toggle]");
  const setToggle = (paused) => { if (!toggle) return; toggle.setAttribute("aria-pressed", String(paused)); toggle.setAttribute("aria-label", paused ? toggle.dataset.labelPlay : toggle.dataset.labelPause); };
  if (hero) requestAnimationFrame(() => hero.classList.add("hero-in"));
  if (heroVideo) {
    if (matchMedia("(orientation: portrait) and (max-width: 900px)").matches && heroVideo.dataset.posterPortrait) heroVideo.poster = heroVideo.dataset.posterPortrait;
    const bar = hero.querySelector("progress");
    function syncProgress() {
      if (!bar) return;
      bar.hidden = !(Number.isFinite(heroVideo.duration) && heroVideo.duration > 0);
      if (!bar.hidden) { bar.max = heroVideo.duration; bar.value = heroVideo.currentTime; }
    }
    ["durationchange","timeupdate","seeked"].forEach(event => heroVideo.addEventListener(event,syncProgress));
    syncProgress();
    heroVideo.addEventListener("play",()=>setToggle(false));
    heroVideo.addEventListener("pause",()=>setToggle(true));
    const allowed = !reduced.matches && !saveData && localStorage.getItem("as:video") !== "paused";
    if (allowed) heroVideo.play().then(() => setToggle(false)).catch(() => setToggle(true)); else { heroVideo.removeAttribute("autoplay"); setToggle(true); }
    toggle?.addEventListener("click", () => {
      if (heroVideo.paused) { heroVideo.play(); localStorage.removeItem("as:video"); setToggle(false); }
      else { heroVideo.pause(); localStorage.setItem("as:video", "paused"); setToggle(true); }
    });
  }

  // Secondary ambient videos: load and play only while visible, never under reduced motion.
  const inview = d.querySelectorAll('video[data-autoplay="inview"]');
  if (inview.length && "IntersectionObserver" in window && !reduced.matches && !saveData) {
    const io = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) { if (target.preload === "none") { target.preload = "auto"; } target.play().catch(() => {}); } else target.pause();
    }), { rootMargin: "100px" });
    inview.forEach((v) => io.observe(v));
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
  let resumeHero=false, opener;
  const film = d.getElementById("vision-film");
  d.querySelectorAll("[data-open-film]").forEach((a) => a.addEventListener("click", (e) => {
    if (!film || typeof film.showModal !== "function") return;
    e.preventDefault(); opener=a; resumeHero=!!heroVideo && !heroVideo.paused; heroVideo?.pause(); film.showModal(); film.querySelector("video")?.play().catch(() => {});
  }));
  film?.addEventListener("close", () => {
    film.querySelector("video")?.pause();
    opener?.focus({preventScroll:true});
    if (resumeHero && !reduced.matches && !d.hidden) heroVideo?.play().catch(()=>setToggle(true));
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

// Keep the submitter enabled so its action reaches the server.
document.querySelectorAll(".market form").forEach((form) => {
  form.addEventListener("submit", (event) => {
    if (event.submitter?.value === "export") return;
    if (form.getAttribute("aria-busy") === "true") return event.preventDefault();
    form.setAttribute("aria-busy", "true");
    const status = document.createElement("span");
    status.setAttribute("role", "status");
    status.textContent = event.submitter?.value === "generate" ? "Writing your story…" : "Working…";
    form.append(status);
    window.addEventListener("pageshow", () => {
      form.removeAttribute("aria-busy");
      status.remove();
    }, { once: true });
  });
});
