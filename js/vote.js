// ============================================================
// Vote page logic
// Two modes:
//   1. Full mode   → vote.html              (all awards, for testing)
//   2. Single mode → vote.html?award=<id>   (scanned QR, one award only)
// ============================================================

(function () {
  // Force cloud mode: if configured but supabase-store didn't activate (old cached JS), reload with cache-bust
  if (typeof SAA_CONFIG !== "undefined" && SAA_CONFIG.SUPABASE_URL && SAA_CONFIG.SUPABASE_KEY && !window.SAA_CLOUD) {
    if (location.search.indexOf("cb=") < 0) {
      var sep = location.search ? "&" : "?";
      location.href = location.pathname + location.search + sep + "cb=" + Date.now();
      return;
    }
  }
  const params = new URLSearchParams(window.location.search);
  const singleAwardId = params.get("award");

  const listEl = document.getElementById("awardList");
  const submitBar = document.getElementById("submitBar");
  const submitBtn = document.getElementById("submitBtn");
  const submitName = document.getElementById("submitName");
  const submitLabel = document.getElementById("submitLabel");
  const progressText = document.getElementById("progressText");
  const progressBox = document.getElementById("progress");
  const toast = document.getElementById("toast");
  const titleH1 = document.querySelector("h1");
  const titleP = document.querySelector("p");

  let pending = null;

  function render() {
    const awards = SAAStore.getAwards();
    const voted = SAAStore.votedAwards();
    listEl.innerHTML = "";

    // ---------- Single-award mode (QR scan) ----------
    if (singleAwardId) {
      progressBox.style.display = "none";
      const award = awards.find((a) => a.id === singleAwardId);
      if (!award) {
        if (window.SAA_CLOUD) {
          listEl.innerHTML = '<div class="card" style="text-align:center; color:var(--text-dim); padding:40px;"><div style="font-size:24px;">⏳</div><div style="margin-top:10px;">Loading live data…</div></div>';
        } else {
          listEl.innerHTML = '<div class="card" style="text-align:center; color:var(--text-dim);">Award not found.</div>';
        }
        return;
      }
      document.title = "Vote · " + award.name;
      if (titleH1) titleH1.textContent = award.name;
      if (titleP) titleP.innerHTML = "Pick one name below, then tap <b>Submit Vote</b>.";

      const winner = SAAStore.getWinner ? SAAStore.getWinner(singleAwardId) : null;
      if (winner) {
        listEl.innerHTML = `<div class="card" style="text-align:center; padding:40px;">
          <div style="font-size:44px; margin-bottom:12px;">🏆</div>
          <div style="font-size:12px; color:var(--gold); letter-spacing:3px;">VOTING CLOSED · WINNER</div>
          <div class="gold-text" style="font-size:24px; font-weight:800; margin-top:8px;">${escapeHtml(winner.candidateName)}</div>
          <div style="font-size:13px; margin-top:6px; color:var(--text-dim);">${winner.votes} votes</div>
        </div>`;
        return;
      }
      if (voted.includes(singleAwardId)) {
        listEl.innerHTML = `<div class="card" style="text-align:center; padding:40px;">
          <div style="font-size:44px; margin-bottom:12px;">✓</div>
          <div style="font-size:20px; font-weight:600; color:var(--green);">Thank you for voting!</div>
          <div style="font-size:14px; margin-top:8px; color:var(--text-dim);">Your vote for ${escapeHtml(award.name)} has been recorded.</div>
        </div>`;
        return;
      }

      const item = document.createElement("div");
      item.className = "award-item";
      const head = document.createElement("div");
      head.className = "award-header";
      head.style.cursor = "default";
      head.innerHTML = `<span style="font-size:16px; font-weight:700;">${escapeHtml(award.name)}</span><span style="color:var(--text-dim); font-size:12px;">${award.candidates.length} candidates</span>`;
      item.appendChild(head);
      award.candidates.forEach((c) => {
        const row = document.createElement("div");
        row.className = "candidate-row";
        row.dataset.candidateId = c.id;
        row.innerHTML = `<div class="candidate-radio"></div><div style="flex:1; font-size:16px;">${escapeHtml(c.name)}</div>`;
        row.addEventListener("click", () => selectCandidate(award.id, c.id, c.name, item));
        item.appendChild(row);
      });
      listEl.appendChild(item);
      return;
    }

    // ---------- Full mode (all awards) ----------
    progressBox.style.display = "flex";
    if (titleH1) titleH1.textContent = "2026 SAA Glory Moment";
    if (titleP) titleP.textContent = "Cast one vote per award. Tap an award to expand, pick a name, then submit.";

    awards.forEach((award, idx) => {
      const isVoted = voted.includes(award.id);
      const item = document.createElement("div");
      item.className = "award-item";
      item.dataset.awardId = award.id;

      const header = document.createElement("div");
      header.className = "award-header";
      header.innerHTML = `
        <div style="display:flex; align-items:center; gap:12px;">
          <span style="font-size:13px; color:var(--gold); font-weight:700; min-width:26px;">${String(idx + 1).padStart(2, "0")}</span>
          <span style="font-size:16px; font-weight:600;">${escapeHtml(award.name)}</span>
        </div>
        <div style="display:flex; align-items:center; gap:10px;">
          ${isVoted ? '<span class="badge-voted">Voted</span>' : ""}
          <span style="color:var(--text-dim); font-size:12px;">${award.candidates.length} candidates</span>
          <span class="chevron" style="transition:transform 0.3s; color:var(--text-dim);">▾</span>
        </div>
      `;

      const body = document.createElement("div");
      body.className = "award-body";
      body.style.display = "none";

      if (isVoted) {
        body.innerHTML = `<div style="padding:24px; text-align:center; color:var(--text-dim);">
          <div style="font-size:28px; margin-bottom:8px;">✓</div>
          <div style="font-weight:600; color:var(--green);">Thank you for voting!</div>
          <div style="font-size:13px; margin-top:6px;">Your vote for this award has been recorded.</div>
        </div>`;
      } else {
        award.candidates.forEach((c) => {
          const row = document.createElement("div");
          row.className = "candidate-row";
          row.dataset.candidateId = c.id;
          row.innerHTML = `<div class="candidate-radio"></div><div style="flex:1; font-size:15px;">${escapeHtml(c.name)}</div>`;
          row.addEventListener("click", () => selectCandidate(award.id, c.id, c.name, item));
          body.appendChild(row);
        });
      }

      header.addEventListener("click", () => {
        const open = body.style.display !== "none";
        document.querySelectorAll(".award-body").forEach((b) => (b.style.display = "none"));
        document.querySelectorAll(".chevron").forEach((c) => (c.style.transform = "rotate(0deg)"));
        if (!open) {
          body.style.display = "block";
          header.querySelector(".chevron").style.transform = "rotate(180deg)";
        }
      });

      item.appendChild(header);
      item.appendChild(body);
      listEl.appendChild(item);
    });

    updateProgress();
  }

  function selectCandidate(awardId, candidateId, candidateName, itemEl) {
    pending = { awardId, candidateId, candidateName };
    itemEl.querySelectorAll(".candidate-row").forEach((r) => r.classList.remove("selected"));
    const row = itemEl.querySelector('[data-candidate-id="' + candidateId + '"]');
    if (row) row.classList.add("selected");
    submitBar.style.display = "block";
    submitName.textContent = candidateName;
    const award = SAAStore.getAward(awardId);
    submitLabel.textContent = "Voting for · " + (award ? award.name : "");
    submitBtn.disabled = false;
    submitBtn.style.opacity = "1";
  }

  function submitVote() {
    if (!pending) return;
    const r = SAAStore.vote(pending.awardId, pending.candidateId);
    if (r === "ok") {
      showToast("✓ Vote submitted!");
      pending = null;
      submitBar.style.display = "none";
      render();
    } else if (r === "voted") {
      showToast("⚠ You've already voted for this award", true);
    } else if (r === "closed") {
      showToast("⏱ Voting is closed for this award", true);
    } else if (r === "locked") {
      showToast("🔒 Results are locked", true);
    } else {
      showToast("⚠ Could not submit, try again", true);
    }
  }

  function showToast(msg, isError) {
    toast.textContent = msg;
    toast.style.background = isError ? "var(--red)" : "var(--green)";
    toast.style.transform = "translateX(-50%) translateY(0)";
    setTimeout(() => (toast.style.transform = "translateX(-50%) translateY(-100px)"), 2200);
  }

  function updateProgress() {
    const voted = SAAStore.votedAwards().length;
    const total = SAAStore.getAwards().length;
    progressText.textContent = voted + " / " + total;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  submitBtn.addEventListener("click", submitVote);
  window.addEventListener("saa:datachange", render);
  render();
})();
