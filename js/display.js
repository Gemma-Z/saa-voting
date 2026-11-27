// ============================================================
// Big screen logic v2 — single fixed layout:
// bar chart + Top 3 + vote QR (bottom-right) + winner banner.
// No demo/mock. Fullscreen API. Cutoff + locked-aware.
// ============================================================

(function () {
  const ctx = document.getElementById("chart").getContext("2d");
  const awardNameEl = document.getElementById("awardName");
  const awardIdxEl = document.getElementById("awardIdx");
  const totalVotesEl = document.getElementById("totalVotes");
  const podiumEl = document.getElementById("podium");
  const nextAwardEl = document.getElementById("nextAward");
  const dotsEl = document.getElementById("dots");
  const qrcodeEl = document.getElementById("qrcode");
  const qrAwardName = document.getElementById("qrAwardName");
  const qrCard = document.getElementById("qrCard");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const fsBtn = document.getElementById("fullscreenBtn");
  const statusEl = document.getElementById("statusBanner");
  const winnerEl = document.getElementById("winnerBanner");

  const COLORS = ["#ffd700", "#c0c0c0", "#cd7f32"];
  const COLOR_BG = ["rgba(255,215,0,0.22)", "rgba(192,192,192,0.20)", "rgba(205,127,50,0.22)"];

  let awards = [];
  let current = 0;
  let chart = null;

  function buildChart() {
    chart = new Chart(ctx, {
      type: "bar",
      data: { labels: [], datasets: [{ data: [], backgroundColor: [], borderColor: [], borderWidth: 2, borderRadius: 8, barPercentage: 0.6 }] },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 600, easing: "easeOutQuart" },
        plugins: { legend: { display: false }, tooltip: { enabled: true, callbacks: { label: (c) => c.parsed.x + " votes" } } },
        scales: {
          x: { beginAtZero: true, ticks: { color: "#a8aecb", font: { size: 15, weight: "700" } }, grid: { color: "rgba(255,255,255,0.06)" } },
          y: { ticks: { color: "#f5f5f7", font: { size: 19, weight: "600" } }, grid: { display: false } }
        }
      }
    });
  }

  function refreshData() { awards = SAAStore.getAwards(); }
  function isClosed(award) { return award.cutoffAt && new Date(award.cutoffAt) < new Date(); }

  function showAward(idx) {
    refreshData();
    if (!awards.length) return;
    current = (idx + awards.length) % awards.length;
    const award = awards[current];

    awardNameEl.textContent = award.name;
    awardIdxEl.textContent = String(current + 1).padStart(2, "0") + " / " + String(awards.length).padStart(2, "0");

    const winner = SAAStore.getWinner ? SAAStore.getWinner(award.id) : null;
    const closed = isClosed(award);

    // status / winner banners
    if (winner) {
      winnerEl.style.display = "flex";
      statusEl.style.display = "none";
      winnerEl.innerHTML = `<div style="font-size:40px;">🏆</div><div><div style="font-size:12px;letter-spacing:4px;color:var(--gold);">WINNER</div><div class="gold-text" style="font-size:28px;font-weight:800;line-height:1.2;">${escapeHtml(winner.candidateName)}</div><div style="font-size:13px;color:var(--text-dim);">${winner.votes} votes</div></div>`;
      qrCard.style.opacity = "0.25";
      qrAwardName.textContent = "Voting closed";
    } else if (closed) {
      winnerEl.style.display = "none";
      statusEl.style.display = "block";
      qrCard.style.opacity = "0.25";
      qrAwardName.textContent = "Voting closed";
    } else {
      winnerEl.style.display = "none";
      statusEl.style.display = "none";
      qrCard.style.opacity = "1";
      renderQR(award);
    }

    // chart + podium (always)
    const top = [...award.candidates].map((c) => ({ id: c.id, name: c.name, votes: c.votes || 0 })).sort((a, b) => b.votes - a.votes).slice(0, 3);
    const labels = [], data = [], bg = [], border = [];
    for (let i = 0; i < 3; i++) { const c = top[i] || { name: "—", votes: 0 }; labels.push(c.name); data.push(c.votes); bg.push(COLOR_BG[i]); border.push(COLORS[i]); }
    chart.data.labels = labels;
    chart.data.datasets[0].data = data;
    chart.data.datasets[0].backgroundColor = bg;
    chart.data.datasets[0].borderColor = border;
    chart.update();

    podiumEl.innerHTML = "";
    top.forEach((c, i) => {
      const cls = i === 0 ? "podium-1" : i === 1 ? "podium-2" : "podium-3";
      const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : "🥉";
      const row = document.createElement("div");
      row.className = cls;
      row.style.cssText = "border-radius:12px; padding:14px 18px; display:flex; align-items:center; gap:12px;";
      row.innerHTML = `<div style="font-size:26px;">${medal}</div><div style="flex:1;"><div style="font-size:16px; font-weight:700;">${escapeHtml(c.name)}</div><div style="font-size:11px; opacity:0.8;">Rank #${i + 1}</div></div><div style="font-size:26px; font-weight:800;">${c.votes}</div>`;
      podiumEl.appendChild(row);
    });

    const nextIdx = (current + 1) % awards.length;
    nextAwardEl.textContent = awards[nextIdx].name;
    renderDots();
    updateTotal();
  }

  function renderQR(award) {
    qrcodeEl.innerHTML = "";
    if (!award) return;
    qrAwardName.textContent = award.name;
    new QRCode(qrcodeEl, { text: saaVoteBase() + award.id, width: 128, height: 128, colorDark: "#0a0e27", colorLight: "#ffffff", correctLevel: QRCode.CorrectLevel.M });
  }

  function renderDots() {
    dotsEl.innerHTML = "";
    awards.forEach((_, i) => {
      const d = document.createElement("div");
      d.style.cssText = "height:8px; flex:1; max-width:40px; border-radius:4px; transition:all 0.3s; " + (i === current ? "background:linear-gradient(90deg,#ffd700,#d4af37);" : "background:rgba(255,255,255,0.12);");
      dotsEl.appendChild(d);
    });
  }

  function updateTotal() {
    const award = awards[current];
    if (!award) { totalVotesEl.textContent = "0"; return; }
    totalVotesEl.textContent = award.candidates.reduce((s, c) => s + (c.votes || 0), 0);
  }

  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  // Fullscreen
  fsBtn.addEventListener("click", () => {
    if (!document.fullscreenElement) { document.documentElement.requestFullscreen().catch(() => {}); }
    else { document.exitFullscreen(); }
  });
  document.addEventListener("fullscreenchange", () => {
    fsBtn.textContent = document.fullscreenElement ? "⤢ Exit Full" : "⤢ Fullscreen";
  });

  prevBtn.addEventListener("click", () => showAward(current - 1));
  nextBtn.addEventListener("click", () => showAward(current + 1));
  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") showAward(current - 1);
    if (e.key === "ArrowRight") showAward(current + 1);
    if (e.key === "f" || e.key === "F") { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); }
  });

  window.addEventListener("saa:datachange", () => showAward(current));

  buildChart();
  showAward(0);
})();
