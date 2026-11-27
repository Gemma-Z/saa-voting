// ============================================================
// Admin v2 — CMS: rename, reorder, cutoff, lock/winners, bulk import,
// live vote status, one-click preview. Cloud real-time synced.
// ============================================================

(function () {
  const listEl = document.getElementById("awardList");
  const toast = document.getElementById("toast");
  const VOTE_BASE = typeof saaVoteBase === "function" ? saaVoteBase() : location.origin + location.pathname.replace(/admin\.html$/, "") + "vote.html?award=";
  const DISPLAY_URL = location.origin + location.pathname.replace(/admin\.html$/, "") + "display.html";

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
      const winner = SAAStore.getWinner ? SAAStore.getWinner(award.id) : null;
      const wrap = document.createElement("div");
      wrap.className = "card";
      wrap.style.marginBottom = "16px";

      const winnerBlock = winner
        ? `<div style="background:linear-gradient(135deg,rgba(255,215,0,0.18),rgba(212,175,55,0.08)); border:1px solid var(--gold); border-radius:10px; padding:10px 14px; margin-bottom:12px; display:flex; align-items:center; gap:10px;"><div style="font-size:24px;">🏆</div><div><div style="font-size:11px;color:var(--gold);letter-spacing:2px;">LOCKED WINNER</div><div style="font-size:16px;font-weight:700;">${escapeHtml(winner.candidateName)}</div><div style="font-size:11px;color:var(--text-dim);">${winner.votes} votes</div></div></div>`
        : "";

      wrap.innerHTML = `
        <div class="award-summary" data-award-id="${award.id}" style="display:flex;align-items:center;gap:12px;cursor:pointer">
          <div style="min-width:28px;font-size:12px;color:var(--gold);font-weight:700">${String(idx + 1).padStart(2, "0")}</div>
          <div style="flex:1">
            <div style="font-size:17px;font-weight:700">${escapeHtml(award.name)}</div>
            <div style="font-size:12px;color:var(--dim);margin-top:3px">${total} votes · ${award.candidates.length} candidates${winner ? " · 🏆 " + escapeHtml(winner.candidateName) : ""}${top ? " · lead " + escapeHtml(top.name) : ""}</div>
          </div>
          <div class="chevron" style="color:var(--dim);font-size:18px;transition:transform .2s">▾</div>
        </div>
        <div class="award-details" data-award-id="${award.id}" style="display:none;margin-top:14px;border-top:1px solid var(--border);padding-top:14px">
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

        ${winnerBlock}

        <div style="display:flex; gap:8px; margin-bottom:12px; flex-wrap:wrap;">
          <button class="btn btn-ghost btn-sm move-up-btn" data-award-id="${award.id}" ${idx === 0 ? "disabled" : ""}>↑ Up</button>
          <button class="btn btn-ghost btn-sm move-down-btn" data-award-id="${award.id}" ${idx === awards.length - 1 ? "disabled" : ""}>↓ Down</button>
          <button class="btn btn-ghost btn-sm save-name-btn" data-award-id="${award.id}">Save Name</button>
          <button class="btn btn-ghost btn-sm reset-one-btn" data-award-id="${award.id}">Reset Votes</button>
          <button class="btn btn-ghost btn-sm clear-cands-btn" data-award-id="${award.id}" style="color:var(--red);">Clear candidates</button>
          <button class="btn btn-ghost btn-sm remove-award-btn" data-award-id="${award.id}" style="color:var(--red);">Delete</button>
        </div>

        <div style="display:flex; gap:8px; margin-bottom:16px; flex-wrap:wrap;">
          ${winner ? '<button class="btn btn-ghost btn-sm unlock-btn" data-award-id="' + award.id + '">🔓 Unlock &amp; reopen</button>' : '<button class="btn btn-gold btn-sm lock-btn" data-award-id="' + award.id + '">🔒 Lock &amp; save winner</button>'}
          <a href="${DISPLAY_URL}" target="_blank" class="btn btn-ghost btn-sm">📊 Big Screen</a>
          <a href="${voteUrl}" target="_blank" class="btn btn-ghost btn-sm">📱 Vote page</a>
        </div>

        <div style="font-size:12px; color:var(--text-dim); letter-spacing:1px; margin-bottom:8px;">CANDIDATES (${award.candidates.length}/32)</div>
        <div class="cand-list" data-award-id="${award.id}"></div>

        <div style="display:flex; gap:8px; margin-top:12px;">
          <input class="input-field new-cand-name" data-award-id="${award.id}" placeholder="Add candidate name…" style="flex:1;" />
          <button class="btn btn-gold btn-sm add-cand-btn" data-award-id="${award.id}">+ Add</button>
          <button class="btn btn-ghost btn-sm bulk-btn" data-award-id="${award.id}">📋 Bulk</button>
        </div>

        <div class="bulk-area" data-award-id="${award.id}" style="display:none; margin-top:10px; background:var(--bg-deep); border:1px solid var(--border); border-radius:10px; padding:12px;">
          <div style="font-size:11px; color:var(--text-dim); margin-bottom:6px;">Paste names — one per line, or comma / 顿号</div>
          <textarea class="input-field bulk-text" data-award-id="${award.id}" placeholder="Alice Chen&#10;Bob Wang&#10;Carol Liu" style="width:100%; height:110px; resize:vertical; font-family:inherit; font-size:13px;"></textarea>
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

      new QRCode(wrap.querySelector("#qr-" + award.id), { text: voteUrl, width: 120, height: 120, colorDark: "#0a0e27", colorLight: "#ffffff", correctLevel: QRCode.CorrectLevel.M });
      listEl.appendChild(wrap);
    });

    bindEvents();
  }

  function bindEvents() {
    // Collapse/expand: one award at a time (accordion)
    document.querySelectorAll(".award-summary").forEach((s) => s.addEventListener("click", () => {
      const id = s.dataset.awardId;
      const d = document.querySelector('.award-details[data-award-id="' + id + '"]');
      const open = d.style.display !== "none";
      document.querySelectorAll(".award-details").forEach((x) => (x.style.display = "none"));
      document.querySelectorAll(".award-summary .chevron").forEach((c) => (c.style.transform = "rotate(0deg)"));
      if (!open) { d.style.display = "block"; s.querySelector(".chevron").style.transform = "rotate(180deg)"; }
    }));
    document.querySelectorAll(".save-name-btn").forEach((b) => b.addEventListener("click", () => {
      const id = b.dataset.awardId;
      const name = document.querySelector('.award-name[data-award-id="' + id + '"]').value.trim();
      if (!name) return showToast("⚠ Name cannot be empty", true);
      SAAStore.renameAward(id, name); showToast("✓ Award renamed");
    }));
    document.querySelectorAll(".reset-one-btn").forEach((b) => b.addEventListener("click", () => { if (confirm("Reset all votes for this award?")) { SAAStore.resetVotes(b.dataset.awardId); showToast("✓ Votes reset"); } }));
    document.querySelectorAll(".remove-award-btn").forEach((b) => b.addEventListener("click", () => { if (confirm("Delete this award and all its candidates?")) { SAAStore.removeAward(b.dataset.awardId); showToast("✓ Award deleted"); } }));
    document.querySelectorAll(".clear-cands-btn").forEach((b) => b.addEventListener("click", () => { if (confirm("Delete ALL candidates for this award? Keeps the award, removes every name.")) { SAAStore.clearCandidates(b.dataset.awardId); showToast("✓ All candidates cleared"); } }));
    document.querySelectorAll(".add-cand-btn").forEach((b) => b.addEventListener("click", () => {
      const id = b.dataset.awardId;
      const inp = document.querySelector('.new-cand-name[data-award-id="' + id + '"]');
      const name = inp.value.trim();
      if (!name) return showToast("⚠ Enter a name", true);
      if (!SAAStore.addCandidate(id, name)) return showToast("⚠ Max 32 candidates", true);
      inp.value = ""; showToast("✓ Candidate added");
    }));
    document.querySelectorAll(".save-cand-btn").forEach((b) => b.addEventListener("click", () => {
      const id = b.dataset.awardId, cid = b.dataset.candId;
      const name = document.querySelector('.cand-name-input[data-award-id="' + id + '"][data-cand-id="' + cid + '"]').value.trim();
      if (!name) return showToast("⚠ Name cannot be empty", true);
      SAAStore.renameCandidate(id, cid, name); showToast("✓ Candidate renamed");
    }));
    document.querySelectorAll(".del-cand-btn").forEach((b) => b.addEventListener("click", () => { if (confirm("Delete this candidate?")) { SAAStore.removeCandidate(b.dataset.awardId, b.dataset.candId); showToast("✓ Deleted"); } }));

    document.querySelectorAll(".bulk-btn").forEach((b) => b.addEventListener("click", () => {
      const a = document.querySelector('.bulk-area[data-award-id="' + b.dataset.awardId + '"]');
      a.style.display = a.style.display === "none" ? "block" : "none";
    }));
    document.querySelectorAll(".bulk-cancel-btn").forEach((b) => b.addEventListener("click", () => { document.querySelector('.bulk-area[data-award-id="' + b.dataset.awardId + '"]').style.display = "none"; }));
    document.querySelectorAll(".bulk-import-btn").forEach((b) => b.addEventListener("click", () => {
      const id = b.dataset.awardId;
      const ta = document.querySelector('.bulk-text[data-award-id="' + id + '"]');
      const names = ta.value.split(/[\n,，、;；\t]+/).map((s) => s.trim()).filter(Boolean);
      if (!names.length) return showToast("⚠ Paste some names", true);
      let added = 0, skipped = 0;
      names.forEach((n, i) => { if (SAAStore.addCandidate(id, n, i)) added++; else skipped++; });
      ta.value = ""; showToast("✓ Added " + added + (skipped ? " · skipped " + skipped : ""));
    }));

    // Reorder
    document.querySelectorAll(".move-up-btn").forEach((b) => b.addEventListener("click", () => { SAAStore.moveAward(b.dataset.awardId, "up"); }));
    document.querySelectorAll(".move-down-btn").forEach((b) => b.addEventListener("click", () => { SAAStore.moveAward(b.dataset.awardId, "down"); }));

    // Lock / unlock
    document.querySelectorAll(".lock-btn").forEach((b) => b.addEventListener("click", () => {
      if (confirm("Lock this award and snapshot the current top candidate as winner?")) { SAAStore.lockAward(b.dataset.awardId); showToast("🏆 Winner saved"); }
    }));
    document.querySelectorAll(".unlock-btn").forEach((b) => b.addEventListener("click", () => {
      if (confirm("Unlock and reopen voting? The winner snapshot will be removed (votes kept).")) { SAAStore.unlockAward(b.dataset.awardId); showToast("✓ Reopened"); }
    }));
  }

  document.getElementById("addAwardBtn").addEventListener("click", () => {
    const name = prompt("Award name:");
    if (!name || !name.trim()) return;
    SAAStore.addAward(name.trim()); showToast("✓ Award added");
  });
  document.getElementById("resetAllBtn").addEventListener("click", () => {
    if (confirm("Reset ALL votes across every award?")) { SAAStore.resetVotes(); showToast("✓ All votes reset"); }
  });

  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function escapeAttr(s) { return escapeHtml(s); }

  let renderTimer = null;
  function debouncedRender() { clearTimeout(renderTimer); renderTimer = setTimeout(render, 120); }
  window.addEventListener("saa:datachange", debouncedRender);
  render();
})();
