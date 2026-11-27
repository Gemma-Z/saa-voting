// ============================================================
// Vote page logic
// ============================================================

(function () {
  const listEl = document.getElementById("awardList");
  const submitBar = document.getElementById("submitBar");
  const submitBtn = document.getElementById("submitBtn");
  const submitName = document.getElementById("submitName");
  const submitLabel = document.getElementById("submitLabel");
  const progressText = document.getElementById("progressText");
  const toast = document.getElementById("toast");

  // pending selection: { awardId, candidateId, candidateName }
  let pending = null;

  function render() {
    const awards = SAAStore.getAwards();
    const voted = SAAStore.votedAwards();
    listEl.innerHTML = "";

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
        // show thank-you state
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
          row.innerHTML = `
            <div class="candidate-radio"></div>
            <div style="flex:1; font-size:15px;">${escapeHtml(c.name)}</div>
          `;
          row.addEventListener("click", function () {
            selectCandidate(award.id, c.id, c.name, item);
          });
          body.appendChild(row);
        });
      }

      header.addEventListener("click", function () {
        const open = body.style.display !== "none";
        // collapse all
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

    // clear previous selection within this item
    itemEl.querySelectorAll(".candidate-row").forEach((r) => r.classList.remove("selected"));
    const row = itemEl.querySelector('[data-candidate-id="' + candidateId + '"]');
    if (row) row.classList.add("selected");

    // show submit bar
    submitBar.style.display = "block";
    submitName.textContent = candidateName;
    const award = SAAStore.getAward(awardId);
    submitLabel.textContent = "Voting for · " + (award ? award.name : "");
    submitBtn.disabled = false;
    submitBtn.style.opacity = "1";
  }

  function submitVote() {
    if (!pending) return;
    const ok = SAAStore.vote(pending.awardId, pending.candidateId);
    if (ok) {
      showToast("✓ Vote submitted!");
      pending = null;
      submitBar.style.display = "none";
      render();
    } else {
      showToast("⚠ Already voted for this award", true);
    }
  }

  function showToast(msg, isError) {
    toast.textContent = msg;
    toast.style.background = isError ? "var(--red)" : "var(--green)";
    toast.style.transform = "translateX(-50%) translateY(0)";
    setTimeout(() => {
      toast.style.transform = "translateX(-50%) translateY(-100px)";
    }, 2200);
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

  // Re-render when data changes (e.g. admin renamed an award)
  window.addEventListener("saa:datachange", render);

  render();
})();
