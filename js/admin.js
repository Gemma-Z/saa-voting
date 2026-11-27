// ============================================================
// Admin page logic — rename awards, manage candidates, reset votes
// ============================================================

(function () {
  const listEl = document.getElementById("awardList");
  const toast = document.getElementById("toast");
  const VOTE_BASE = typeof saaVoteBase === "function" ? saaVoteBase() : location.origin + location.pathname.replace(/admin\.html$/, "") + "vote.html?award=";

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
      const voteUrl = VOTE_BASE + award.id;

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
          <button class="btn btn-ghost btn-sm bulk-btn" data-award-id="${award.id}">📋 Bulk</button>
        </div>

        <div class="bulk-area" data-award-id="${award.id}" style="display:none; margin-top:10px; background:var(--bg-deep); border:1px solid var(--border); border-radius:10px; padding:12px;">
          <div style="font-size:11px; color:var(--text-dim); margin-bottom:6px;">Paste names — one per line, or separated by comma / 顿号</div>
          <textarea class="input-field bulk-text" data-award-id="${award.id}" placeholder="Alice Chen&#10;Bob Wang&#10;Carol Liu&#10;David Zhang" style="width:100%; height:110px; resize:vertical; font-family:inherit; font-size:13px;"></textarea>
          <div style="display:flex; gap:8px; margin-top:8px;">
            <button class="btn btn-gold btn-sm bulk-import-btn" data-award-id="${award.id}">Import</button>
            <button class="btn btn-ghost btn-sm bulk-cancel-btn" data-award-id="${award.id}">Cancel</button>
          </div>
        </div>

        <div style="margin-top:16px; display:flex; gap:14px; align-items:center; background:var(--bg-deep); border:1px solid var(--border); border-radius:12px; padding:12px;">
          <div id="qr-${award.id}" style="background:#fff; padding:8px; border-radius:8px; flex-shrink:0;"></div>
          <div style="flex:1; min-width:0;">
            <div style="font-size:11px; color:var(--text-dim); letter-spacing:1px;">VOTE QR · scan = this award only</div>
            <a href="${voteUrl}" target="_blank" style="color:var(--gold); font-size:11px; word-break:break-all; display:block; margin-top:4px;">${voteUrl}</a>
          </div>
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

      // render QR code for this award
      new QRCode(wrap.querySelector("#qr-" + award.id), { text: voteUrl, width: 120, height: 120, colorDark: "#0a0e27", colorLight: "#ffffff", correctLevel: QRCode.CorrectLevel.M });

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

    // Bulk import toggle + import
    document.querySelectorAll(".bulk-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.awardId;
        const area = document.querySelector('.bulk-area[data-award-id="' + id + '"]');
        area.style.display = area.style.display === "none" ? "block" : "none";
      });
    });
    document.querySelectorAll(".bulk-cancel-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelector('.bulk-area[data-award-id="' + btn.dataset.awardId + '"]').style.display = "none";
      });
    });
    document.querySelectorAll(".bulk-import-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.awardId;
        const ta = document.querySelector('.bulk-text[data-award-id="' + id + '"]');
        const names = ta.value.split(/[\n,，、;；\t]+/).map((s) => s.trim()).filter(Boolean);
        if (!names.length) return showToast("⚠ Paste some names first", true);
        let added = 0, skipped = 0;
        names.forEach((n) => { if (SAAStore.addCandidate(id, n)) added++; else skipped++; });
        ta.value = "";
        showToast("✓ Added " + added + (skipped ? " · skipped " + skipped + " (max 32)" : ""));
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
