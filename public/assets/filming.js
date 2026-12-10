// Filming mode (demo): scene-by-scene, offline-friendly, progress saved locally.
(() => {
  const root = document.querySelector(".filming");
  if (!root) return;
  let kit;
  try { kit = JSON.parse(sessionStorage.getItem("as:studio:kit") || "null"); } catch { kit = null; }
  const embedded = JSON.parse(document.getElementById("kit-data").textContent);
  kit = kit && Array.isArray(kit.storyboard) ? kit : embedded;
  const key = "as:filming:" + root.dataset.kitKey;
  const scenes = [...root.querySelectorAll(".fm-scene")];
  const state = (() => { try { return JSON.parse(localStorage.getItem(key) || "{}"); } catch { return {}; } })();
  state.scenes = state.scenes || {}; state.checks = state.checks || {}; state.notes = state.notes || {};
  let idx = Math.min(state.idx || 0, scenes.length - 1);
  const save = () => { try { localStorage.setItem(key, JSON.stringify({ ...state, idx })); } catch { /* ignore */ } };
  const doneEl = root.querySelector("[data-fm-done]"), bar = root.querySelector("[data-fm-bar]"), missing = root.querySelector("[data-missing]");

  const render = () => {
    scenes.forEach((s, i) => { s.hidden = i !== idx; const n = s.dataset.scene; if (state.scenes[n]) s.dataset.state = state.scenes[n]; else delete s.dataset.state; });
    const done = Object.values(state.scenes).filter((v) => v === "captured").length;
    doneEl.textContent = done; bar.style.setProperty("--p", (done / scenes.length * 100) + "%");
    const miss = scenes.filter((s) => state.scenes[s.dataset.scene] !== "captured").map((s) => s.dataset.scene);
    missing.textContent = miss.length && miss.length < scenes.length ? `Still missing: scene ${miss.join(", ")}` : miss.length ? "" : "All scenes captured. Back up your footage twice before leaving.";
    root.querySelector("[data-prev]").disabled = idx === 0; root.querySelector("[data-next]").disabled = idx === scenes.length - 1;
  };
  root.querySelectorAll("[data-check]").forEach((c) => { c.checked = !!state.checks[c.dataset.check]; c.addEventListener("change", () => { state.checks[c.dataset.check] = c.checked; save(); }); });
  root.querySelectorAll("[data-notes]").forEach((t) => { t.value = state.notes[t.dataset.notes] || ""; t.addEventListener("input", () => { state.notes[t.dataset.notes] = t.value; save(); }); });
  root.querySelectorAll("[data-mark]").forEach((b) => b.addEventListener("click", () => {
    const n = b.closest(".fm-scene").dataset.scene; state.scenes[n] = b.dataset.mark; save(); render();
    if (b.dataset.mark === "captured" && idx < scenes.length - 1) { idx++; save(); render(); scenes[idx].querySelector("h2")?.focus?.(); }
  }));
  root.querySelector("[data-prev]").addEventListener("click", () => { idx = Math.max(0, idx - 1); save(); render(); });
  root.querySelector("[data-next]").addEventListener("click", () => { idx = Math.min(scenes.length - 1, idx + 1); save(); render(); });
  scenes.forEach((s) => { const h = s.querySelector("h2"); h.tabIndex = -1; });

  // Teleprompter: voice-over / dialogue of the current scene, scrolling at adjustable speed.
  const view = root.querySelector("[data-prompter-view]"), text = view.querySelector("[data-prompter-text]");
  let speed = 1, raf = 0, playing = false, opener = null;
  const tick = () => { text.scrollTop += speed * 0.6; raf = requestAnimationFrame(tick); };
  const stop = () => { cancelAnimationFrame(raf); playing = false; };
  root.querySelectorAll("[data-prompter]").forEach((b) => b.addEventListener("click", () => {
    const n = Number(b.closest(".fm-scene").dataset.scene);
    const line = kit.script.find((s) => s.scene === n)?.voiceover || kit.storyboard[n - 1]?.dialogue || "";
    text.textContent = line || "(No spoken line in this scene — capture natural sound.)";
    text.scrollTop = 0; opener = b; view.hidden = false; view.querySelector("[data-prompter-play]").focus();
  }));
  view.querySelector("[data-prompter-play]").addEventListener("click", () => { playing ? stop() : (playing = true, tick()); });
  view.querySelectorAll("[data-prompter-speed]").forEach((b) => b.addEventListener("click", () => { speed = Math.max(0.25, Math.min(4, speed + Number(b.dataset.prompterSpeed) * 0.25)); }));
  const close = () => { stop(); view.hidden = true; opener?.focus(); };
  view.querySelector("[data-prompter-close]").addEventListener("click", close);
  document.addEventListener("keydown", (e) => { if (!view.hidden && e.key === "Escape") close(); });
  render();
})();
