// ============================================================
// Storage Layer
// Demo version: localStorage. Swap internals for Supabase/Firebase
// later — the public API stays the same.
// ============================================================

var SAAStore = (function () {
  const KEY = "saa_voting_data_v1";
  const VOTED_KEY = "saa_voted_awards_v1"; // which awards this device voted

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) {
        save(DEFAULT_DATA);
        return DEFAULT_DATA;
      }
      return JSON.parse(raw);
    } catch (e) {
      console.error("Failed to load data, falling back to default.", e);
      return DEFAULT_DATA;
    }
  }

  function save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
    // Notify other tabs/windows on the same browser
    window.dispatchEvent(new CustomEvent("saa:datachange"));
  }

  // ----- Public API -----

  function getAll() {
    return load();
  }

  function getEventTitle() {
    return load().eventTitle || "2026 SAA Glory Moment";
  }

  function getAwards() {
    return load().awards;
  }

  function getAward(awardId) {
    return load().awards.find((a) => a.id === awardId);
  }

  // Cast a vote. Returns "ok" | "voted" | "closed" | "locked" | "error"
  function vote(awardId, candidateId, voterName) {
    const data = load();
    const award = data.awards.find((a) => a.id === awardId);
    if (!award) return "error";
    const cand = award.candidates.find((c) => c.id === candidateId);
    if (!cand) return "error";
    const voted = votedAwards();
    if (voted.includes(awardId)) return "voted";
    if (award._locked) return "locked";
    if (award.cutoffAt && new Date(award.cutoffAt) < new Date()) return "closed";
    cand.votes = (cand.votes || 0) + 1;
    save(data);
    markVoted(awardId, voterName || "anonymous");
    return "ok";
  }

  // ---- ordering / cutoff / lock (Supabase store implements these for real) ----
  function moveAward(id, dir) {
    const data = load();
    const i = data.awards.findIndex((a) => a.id === id);
    const j = dir === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= data.awards.length) return false;
    const tmp = data.awards[i]; data.awards[i] = data.awards[j]; data.awards[j] = tmp;
    save(data); return true;
  }
  function setCutoff(awardId, iso) { const d = load(); const a = d.awards.find((x) => x.id === awardId); if (a) { a.cutoffAt = iso; save(d); } return true; }
  function clearCutoff(awardId) { return setCutoff(awardId, null); }
  function lockAward(awardId) {
    const d = load(); const a = d.awards.find((x) => x.id === awardId); if (!a) return false;
    const top = [...a.candidates].sort((x, y) => (y.votes || 0) - (x.votes || 0))[0];
    if (!top) return false;
    a._locked = true; a._winner = { candidateId: top.id, candidateName: top.name, votes: top.votes || 0 };
    save(d); return true;
  }
  function unlockAward(awardId) { const d = load(); const a = d.awards.find((x) => x.id === awardId); if (a) { a._locked = false; delete a._winner; save(d); } return true; }
  function getWinner(awardId) { const a = getAward(awardId); return (a && a._winner) || null; }

  // ---- award management ----
  function renameAward(awardId, newName) {
    const data = load();
    const award = data.awards.find((a) => a.id === awardId);
    if (!award) return false;
    award.name = newName;
    save(data);
    return true;
  }

  function addCandidate(awardId, name) {
    const data = load();
    const award = data.awards.find((a) => a.id === awardId);
    if (!award) return false;
    if (award.candidates.length >= 32) return false; // max 32
    const id = award.id + "-" + Date.now().toString(36);
    award.candidates.push({ id, name, votes: 0 });
    save(data);
    return true;
  }

  function renameCandidate(awardId, candidateId, newName) {
    const data = load();
    const award = data.awards.find((a) => a.id === awardId);
    if (!award) return false;
    const cand = award.candidates.find((c) => c.id === candidateId);
    if (!cand) return false;
    cand.name = newName;
    save(data);
    return true;
  }

  function removeCandidate(awardId, candidateId) {
    const data = load();
    const award = data.awards.find((a) => a.id === awardId);
    if (!award) return false;
    award.candidates = award.candidates.filter((c) => c.id !== candidateId);
    save(data);
    return true;
  }

  function clearCandidates(awardId) {
    const data = load();
    const award = data.awards.find((a) => a.id === awardId);
    if (!award) return false;
    award.candidates = [];
    save(data);
    return true;
  }

  function addAward(name) {
    const data = load();
    const id = "award-" + Date.now().toString(36);
    data.awards.push({ id, name, candidates: [] });
    save(data);
    return id;
  }

  function removeAward(awardId) {
    const data = load();
    data.awards = data.awards.filter((a) => a.id !== awardId);
    save(data);
  }

  function resetVotes(awardId) {
    const data = load();
    if (awardId) {
      const award = data.awards.find((a) => a.id === awardId);
      if (award) award.candidates.forEach((c) => (c.votes = 0));
    } else {
      data.awards.forEach((a) => a.candidates.forEach((c) => (c.votes = 0)));
    }
    save(data);
    clearVoted();
  }

  // ---- results ----
  // Returns top N candidates sorted desc
  function getTopN(awardId, n) {
    const award = getAward(awardId);
    if (!award) return [];
    return [...award.candidates]
      .map((c) => ({ id: c.id, name: c.name, votes: c.votes || 0 }))
      .sort((a, b) => b.votes - a.votes)
      .slice(0, n);
  }

  function getTotalVotes(awardId) {
    const award = getAward(awardId);
    if (!award) return 0;
    return award.candidates.reduce((sum, c) => sum + (c.votes || 0), 0);
  }

  // ---- voting tracking (per device) ----
  function votedAwards() {
    try {
      return JSON.parse(localStorage.getItem(VOTED_KEY) || "[]");
    } catch (e) {
      return [];
    }
  }

  function markVoted(awardId, voterName) {
    const voted = votedAwards();
    voted.push(awardId);
    localStorage.setItem(VOTED_KEY, JSON.stringify(voted));
  }

  function hasVoted(awardId) {
    return votedAwards().includes(awardId);
  }

  function clearVoted() {
    localStorage.removeItem(VOTED_KEY);
  }

  return {
    getAll,
    getEventTitle,
    getAwards,
    getAward,
    vote,
    renameAward,
    moveAward,
    setCutoff,
    clearCutoff,
    lockAward,
    unlockAward,
    getWinner,
    addCandidate,
    renameCandidate,
    removeCandidate,
    clearCandidates,
    addAward,
    removeAward,
    resetVotes,
    getTopN,
    getTotalVotes,
    hasVoted,
    votedAwards,
    clearVoted
  };
})();

// Cross-tab sync via storage event
window.addEventListener("storage", function (e) {
  if (e.key === "saa_voting_data_v1" || e.key === "saa_voted_awards_v1") {
    window.dispatchEvent(new CustomEvent("saa:datachange"));
  }
});
