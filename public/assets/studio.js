// Studio demo: POST the brief, swap in the server-rendered Creator Kit.
(() => {
  const form = document.getElementById("studio-form"), out = document.getElementById("studio-output");
  if (!form || !out) return;
  const status = form.querySelector(".form-status");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const body = Object.fromEntries([...fd.keys()].map((k) => [k, k === "equipment" ? fd.getAll(k) : fd.get(k)]));
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true; status.textContent = "Auri is drafting your Creator Kit…";
    try {
      const r = await fetch("/api/studio/kit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok || !j.ok) { status.textContent = j.details ? "Please fill in: " + Object.keys(j.details).join(", ") : (j.error || "Could not generate the kit."); return; }
      out.innerHTML = j.html; // server-rendered, auto-escaped fragment
      window.ASTabs?.(out);
      try { sessionStorage.setItem("as:studio:kit", JSON.stringify(j.kit)); } catch { /* ignore */ }
      status.textContent = `Creator Kit ready — ${j.kit.storyboard.length} scenes, ${j.kit.shotList.length} shots, engine: ${j.engine.engine} ${j.engine.version}.`;
      out.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    } catch { status.textContent = "Network problem — please try again."; }
    finally { btn.disabled = false; }
  });
})();
