// ============================================================
// Admin page logic — rename awards, manage candidates, reset votes
// ============================================================

(function () {
  const listEl = document.getElementById("awardList");
  const toast = document.getElementById("toast");

  function showToast(msg, isError) {
    toast.textContent = msg;
    toast.style.background = isError ? "var(--red)" : "var(--green)";
    toast.style.transform = "translateX(-50%) translateY(0)";
    setTimeout(() => (toast.style.transform = "translateX(-50%) translateY(-100px)"), 1800);
  }

  function render() {
    const awards = SAAStore.getAwards();
    listEl.innerHTML = "";

    awards.forEach((award, idx) => {
      const total = award.candidates.reduce((s, c) => s + (c.votes || 0), 0);
      const top = [...award.candidates].sort((a, b) => (b.votes || 0) - (a.votes || 0))[0];

      const wrap = document.createElement("div");
      wrap.className = "card";
      wrap.style.marginBottom = "16px";

      wrap.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:14px; margin-bottom:14px; flex-wrap:wrap;">
          <div style="flex:1; min-width:240px;">
            <div style="font-size:11px; color:var(--text-dim); letter-spacing:2px;">AWARD ${String(idx + 1).padStart(2, "0")}</div>
            <input class="input-field award-name" data-award-id="${award.id}" value="${escapeAttr(award.name)}" style="font-size:18px; font-weight:700; margin-top:6px;" />
          </div>
          <div style="text-align:right;">
            <div style="font-size:11px; color:var(--text-dim);">TOTAL VOTES</div>
            <div class="gold-text" style="font-size:22px; font-weight:800;">${total}</div>
            ${top ? `<div style="font-size:11px; color:var(--text-dim); margin-top:4px;">Lead: ${escapeHtml(top.name)} (${top.votes})</div>` : ""}
          </div>
        </div>

        <div style="display:flex; gap:8px; margin-bottom:16px; flex-wrap:wrap;">
          <button class="btn btn-ghost btn-sm save-name-btn" data-award-id="${award.id}">Save Name</button>
          <button class="btn btn-ghost btn-sm reset-one-btn" data-award-id="${award.id}">Reset Votes</button>
          <button class="btn btn-ghost btn-sm remove-award-btn" data-award-id="${award.id}" style="color:var(--red);">Delete Award</button>
        </div>

        <div style="font-size:12px; color:var(--text-dim); letter-spacing:1px; margin-bottom:8px;">CANDIDATES (${award.candidates.length}/32)</div>
        <div class="cand-list" data-award-id="${award.id}"></div>

        <div style="display:flex; gap:8px; margin-top:12px;">
          <input class="input-field new-cand-name" data-award-id="${award.id}" placeholder="Add candidate name…" style="flex:1;" />
          <button class="btn btn-gold btn-sm add-cand-btn" data-award-id="${award.id}">+ Add</button>
        </div>
      `;

      const candList = wrap.querySelector(".cand-list");
      award.candidates.forEach((c) => {
        const row = document.createElement("div");
        row.style.cssText = "display:flex; align-items:center; gap:10px; padding:8px 0; border-bottom:1px solid var(--border);";
        row.innerHTML = `
          <input class="input-field cand-name-input" data-award-id="${award.id}" data-cand-id="${c.id}" value="${escapeAttr(c.name)}" style="flex:1; font-size:14px;" />
          <span style="font-size:13px; color:var(--gold); min-width:50px; text-align:right; font-weight:600;">${c.votes || 0}</span>
          <button class="btn btn-ghost btn-sm save-cand-btn" data-award-id="${award.id}" data-cand-id="${c.id}" style="padding:6px 10px;">Save</button>
          <button class="btn btn-danger btn-sm del-cand-btn" data-award-id="${award.id}" data-cand-id="${c.id}" style="padding:6px 10px;">✕</button>
        `;
        candList.appendChild(row);
      });

      listEl.appendChild(wrap);
    });

    bindEvents();
  }

  function bindEvents() {
    // Save award name
    document.querySelectorAll(".save-name-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.awardId;
        const input = document.querySelector('.award-name[data-award-id="' + id + '"]');
        const name = input.value.trim();
        if (!name) return showToast("⚠ Name cannot be empty", true);
        SAAStore.renameAward(id, name);
        showToast("✓ Award renamed");
      });
    });

    // Reset one award votes
    document.querySelectorAll(".reset-one-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!confirm("Reset all votes for this award?")) return;
        SAAStore.resetVotes(btn.dataset.awardId);
        showToast("✓ Votes reset");
        render();
      });
    });

    // Remove award
    document.querySelectorAll(".remove-award-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!confirm("Delete this award and all its candidates?")) return;
        SAAStore.removeAward(btn.dataset.awardId);
        showToast("✓ Award deleted");
        render();
      });
    });

    // Add candidate
    document.querySelectorAll(".add-cand-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.awardId;
        const input = document.querySelector('.new-cand-name[data-award-id="' + id + '"]');
        const name = input.value.trim();
        if (!name) return showToast("⚠ Enter a name", true);
        const ok = SAAStore.addCandidate(id, name);
        if (!ok) return showToast("⚠ Max 32 candidates reached", true);
        input.value = "";
        showToast("✓ Candidate added");
        render();
      });
    });

    // Save candidate name
    document.querySelectorAll(".save-cand-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.awardId;
        const cid = btn.dataset.candId;
        const input = document.querySelector('.cand-name-input[data-award-id="' + id + '"][data-cand-id="' + cid + '"]');
        const name = input.value.trim();
        if (!name) return showToast("⚠ Name cannot be empty", true);
        SAAStore.renameCandidate(id, cid, name);
        showToast("✓ Candidate renamed");
      });
    });

    // Delete candidate
    document.querySelectorAll(".del-cand-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!confirm("Delete this candidate?")) return;
        SAAStore.removeCandidate(btn.dataset.awardId, btn.dataset.candId);
        showToast("✓ Candidate deleted");
        render();
      });
    });
  }

  // Top buttons
  document.getElementById("addAwardBtn").addEventListener("click", () => {
    const name = prompt("Award name:");
    if (!name || !name.trim()) return;
    SAAStore.addAward(name.trim());
    showToast("✓ Award added");
    render();
  });

  document.getElementById("resetAllBtn").addEventListener("click", () => {
    if (!confirm("Reset ALL votes across every award? This cannot be undone.")) return;
    SAAStore.resetVotes();
    showToast("✓ All votes reset");
    render();
  });

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function escapeAttr(s) {
    return escapeHtml(s);
  }

  window.addEventListener("saa:datachange", render);
  render();
})();
