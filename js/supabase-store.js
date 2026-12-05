// ============================================================
// Supabase cloud store v2 — Single Source of Truth.
// Reads from cache (sync API), writes async + real-time refresh.
// Adds: cutoff_at, winners, lock_award, award reordering.
// ============================================================

(function () {
  if (typeof SAA_CONFIG === "undefined") return;
  if (!SAA_CONFIG.SUPABASE_URL || !SAA_CONFIG.SUPABASE_KEY) return;
  if (typeof supabase === "undefined") { console.warn("supabase-js not loaded"); return; }

  const client = supabase.createClient(SAA_CONFIG.SUPABASE_URL, SAA_CONFIG.SUPABASE_KEY, {
    realtime: { params: { eventsPerSecond: 10 } }
  });

  let cache = { eventTitle: "2026 SAA Glory Moment", awards: [], winners: {} };
  let votedSet = new Set();

  function voterId() {
    let v = localStorage.getItem("saa_voter_uuid");
    if (!v) { v = "v-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8); localStorage.setItem("saa_voter_uuid", v); }
    return v;
  }
  function dispatch() { window.dispatchEvent(new CustomEvent("saa:datachange")); }

  async function fetchAll() {
    let [aw, cd, wn] = await Promise.all([
      client.from("awards").select("*").order("pos"),
      client.from("candidates").select("*"),
      client.from("winners").select("*")
    ]);
    if (aw.error || cd.error) {
      await new Promise((r) => setTimeout(r, 800));
      [aw, cd, wn] = await Promise.all([
        client.from("awards").select("*").order("pos"),
        client.from("candidates").select("*"),
        client.from("winners").select("*")
      ]);
    }
    if (aw.error || cd.error) { console.error("fetchAll error:", aw.error || cd.error); return; }
    const winners = {};
    (wn.data || []).forEach((w) => { winners[w.award_id] = { candidateId: w.candidate_id, candidateName: w.candidate_name, votes: w.votes, lockedAt: w.locked_at }; });
    cache.winners = winners;
    cache.awards = aw.data.map((a) => ({
      id: a.id,
      name: a.name,
      pos: a.pos,
      cutoffAt: a.cutoff_at || null,
      locked: !!winners[a.id],
      candidates: cd.data
        .filter((c) => c.award_id === a.id)
        .sort((x, y) => x.id.localeCompare(y.id))
        .map((c) => ({ id: c.id, name: c.name, votes: c.votes || 0 }))
    }));
    dispatch();
  }

  async function fetchVoted() {
    const { data, error } = await client.from("votes").select("award_id").eq("voter", voterId());
    if (error) return;
    votedSet = new Set(data.map((r) => r.award_id));
    dispatch();
  }

  let rtTimer = null;
  const rtDebounced = () => { clearTimeout(rtTimer); rtTimer = setTimeout(fetchAll, 150); };
  client.channel("saa-live")
    .on("postgres_changes", { event: "*", schema: "public", table: "candidates" }, rtDebounced)
    .on("postgres_changes", { event: "*", schema: "public", table: "awards" }, rtDebounced)
    .on("postgres_changes", { event: "*", schema: "public", table: "winners" }, rtDebounced)
    .subscribe();

  fetchAll(); fetchVoted();

  const CloudStore = {
    getAll() { return cache; },
    getEventTitle() { return cache.eventTitle; },
    getAwards() { return cache.awards; },
    getAward(id) { return cache.awards.find((a) => a.id === id); },
    getWinner(awardId) { return cache.winners[awardId] || null; },

    // Returns: "ok" | "voted" | "locked" | "error"
    vote(awardId, candidateId) {
      if (votedSet.has(awardId)) return "voted";
      if (cache.winners[awardId]) return "locked";
      client.rpc("vote_for", { p_award_id: awardId, p_candidate_id: candidateId, p_voter: voterId() })
        .then(({ error }) => {
          if (!error) { votedSet.add(awardId); fetchAll(); return; }
          const msg = String(error.message || "");
          if (msg.includes("ALREADY_VOTED")) { votedSet.add(awardId); dispatch(); }
          else if (msg.includes("VOTING_CLOSED") || msg.includes("AWARD_LOCKED")) { fetchAll(); }
          else console.error(error);
        });
      return "ok";
    },

    hasVoted(awardId) { return votedSet.has(awardId); },
    votedAwards() { return [...votedSet]; },
    clearVoted() { votedSet.clear(); },

    renameAward(id, name) { client.from("awards").update({ name }).eq("id", id).then(() => fetchAll()); return true; },

    // Reorder: swap pos with neighbour
    moveAward(id, dir) {
      const list = cache.awards;
      const i = list.findIndex((a) => a.id === id);
      if (i < 0) return false;
      const j = dir === "up" ? i - 1 : i + 1;
      if (j < 0 || j >= list.length) return false;
      const a = list[i], b = list[j];
      Promise.all([
        client.from("awards").update({ pos: b.pos }).eq("id", a.id),
        client.from("awards").update({ pos: a.pos }).eq("id", b.id)
      ]).then(() => fetchAll());
      return true;
    },

    addCandidate(awardId, name, seq) {
      const award = this.getAward(awardId);
      if (award && award.candidates.length >= 40) return false;
      // id encodes paste order: same batch prefix + 000,001,002… keeps the list in pasted order
      const id = awardId + "-b" + Date.now().toString(36) + "-" + String(seq || 0).padStart(3, "0");
      client.from("candidates").insert({ id, award_id: awardId, name, votes: 0 })
        .then(({ error }) => { if (error) console.error(error); fetchAll(); });
      return true;
    },
    renameCandidate(awardId, candidateId, newName) { client.from("candidates").update({ name: newName }).eq("id", candidateId).then(() => fetchAll()); return true; },
    removeCandidate(awardId, candidateId) { client.from("candidates").delete().eq("id", candidateId).then(() => fetchAll()); return true; },
    clearCandidates(awardId) { client.from("candidates").delete().eq("award_id", awardId).then(() => fetchAll()); return true; },

    addAward(name) {
      const id = "award-" + Date.now().toString(36);
      client.from("awards").insert({ id, name, pos: cache.awards.length + 1 }).then(() => fetchAll());
      return id;
    },
    removeAward(id) { client.from("awards").delete().eq("id", id).then(() => fetchAll()); return true; },

    // Lock = snapshot winner
    lockAward(awardId) { client.rpc("lock_award", { p_award_id: awardId }).then(({ error }) => { if (error) console.error(error); fetchAll(); }); return true; },
    unlockAward(awardId) { client.from("winners").delete().eq("award_id", awardId).then(() => fetchAll()); return true; },

    resetVotes(awardId) {
      const up = awardId ? client.from("candidates").update({ votes: 0 }).eq("award_id", awardId) : client.from("candidates").update({ votes: 0 }).neq("id", "");
      up.then(() => {
        const del = awardId ? client.from("votes").delete().eq("award_id", awardId) : client.from("votes").delete().neq("id", 0);
        return del;
      }).then(() => { if (!awardId) votedSet.clear(); fetchAll(); });
      return true;
    },

    getTopN(awardId, n) {
      const a = this.getAward(awardId);
      if (!a) return [];
      return [...a.candidates].map((c) => ({ id: c.id, name: c.name, votes: c.votes || 0 })).sort((x, y) => y.votes - x.votes).slice(0, n);
    },
    getTotalVotes(awardId) {
      const a = this.getAward(awardId);
      if (!a) return 0;
      return a.candidates.reduce((s, c) => s + (c.votes || 0), 0);
    }
  };

  SAAStore = CloudStore;
  window.SAA_CLOUD = true;
  console.log("SAA cloud store v2 active");
})();
