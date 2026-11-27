// ============================================================
// Supabase cloud store — automatically replaces the localStorage
// SAAStore when SAA_CONFIG.SUPABASE_URL + SUPABASE_KEY are set
// in js/config.js. Reads are served from an in-memory cache
// (same sync API, pages don't change); writes are async and the
// real-time channel refreshes everyone instantly.
// ============================================================

(function () {
  if (typeof SAA_CONFIG === "undefined") return;
  if (!SAA_CONFIG.SUPABASE_URL || !SAA_CONFIG.SUPABASE_KEY) return; // stay on localStorage demo mode
  if (typeof supabase === "undefined") { console.warn("supabase-js not loaded — staying on localStorage"); return; }

  const client = supabase.createClient(SAA_CONFIG.SUPABASE_URL, SAA_CONFIG.SUPABASE_KEY);

  let cache = { eventTitle: "2026 SAA Glory Moment", awards: [] };
  let votedSet = new Set(); // awards this browser has voted (from votes table)

  function voterId() {
    let v = localStorage.getItem("saa_voter_uuid");
    if (!v) {
      v = "v-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
      localStorage.setItem("saa_voter_uuid", v);
    }
    return v;
  }

  function dispatch() { window.dispatchEvent(new CustomEvent("saa:datachange")); }

  async function fetchAll() {
    const [aw, cd] = await Promise.all([
      client.from("awards").select("*").order("pos"),
      client.from("candidates").select("*")
    ]);
    if (aw.error || cd.error) { console.error("fetchAll error:", aw.error || cd.error); return; }
    cache.awards = aw.data.map((a) => ({
      id: a.id,
      name: a.name,
      candidates: cd.data
        .filter((c) => c.award_id === a.id)
        .map((c) => ({ id: c.id, name: c.name, votes: c.votes || 0 }))
    }));
    dispatch();
  }

  async function fetchVoted() {
    const { data, error } = await client.from("votes").select("award_id").eq("voter", voterId());
    if (error) { console.error(error); return; }
    votedSet = new Set(data.map((r) => r.award_id));
    dispatch();
  }

  // Real-time: any change to candidates/awards refreshes every open page
  client.channel("saa-live")
    .on("postgres_changes", { event: "*", schema: "public", table: "candidates" }, () => fetchAll())
    .on("postgres_changes", { event: "*", schema: "public", table: "awards" }, () => fetchAll())
    .subscribe();

  fetchAll();
  fetchVoted();

  const CloudStore = {
    getAll() { return cache; },
    getEventTitle() { return cache.eventTitle; },
    getAwards() { return cache.awards; },
    getAward(id) { return cache.awards.find((a) => a.id === id); },

    // Fire-and-forget: server checks duplicate via vote_for() RPC (atomic)
    vote(awardId, candidateId) {
      if (votedSet.has(awardId)) return false;
      client.rpc("vote_for", { p_award_id: awardId, p_candidate_id: candidateId, p_voter: voterId() })
        .then(({ error }) => {
          if (error) {
            if (!String(error.message).includes("ALREADY_VOTED")) console.error(error);
            return;
          }
          votedSet.add(awardId);
          fetchAll();
        });
      return true;
    },

    hasVoted(awardId) { return votedSet.has(awardId); },
    votedAwards() { return [...votedSet]; },
    clearVoted() { votedSet.clear(); },

    renameAward(id, name) {
      client.from("awards").update({ name }).eq("id", id).then(() => fetchAll());
      return true;
    },

    addCandidate(awardId, name) {
      const award = this.getAward(awardId);
      if (award && award.candidates.length >= 32) return false;
      const id = awardId + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      client.from("candidates").insert({ id, award_id: awardId, name, votes: 0 })
        .then(({ error }) => { if (error) console.error(error); fetchAll(); });
      return true;
    },

    renameCandidate(awardId, candidateId, newName) {
      client.from("candidates").update({ name: newName }).eq("id", candidateId).then(() => fetchAll());
      return true;
    },

    removeCandidate(awardId, candidateId) {
      client.from("candidates").delete().eq("id", candidateId).then(() => fetchAll());
      return true;
    },

    addAward(name) {
      const id = "award-" + Date.now().toString(36);
      client.from("awards").insert({ id, name, pos: cache.awards.length + 1 }).then(() => fetchAll());
      return id;
    },

    removeAward(id) {
      client.from("awards").delete().eq("id", id).then(() => fetchAll());
      return true;
    },

    resetVotes(awardId) {
      const up = awardId
        ? client.from("candidates").update({ votes: 0 }).eq("award_id", awardId)
        : client.from("candidates").update({ votes: 0 }).neq("id", "");
      up.then(() => {
        const del = awardId
          ? client.from("votes").delete().eq("award_id", awardId)
          : client.from("votes").delete().neq("id", 0);
        return del;
      }).then(() => {
        if (!awardId) votedSet.clear();
        fetchAll();
      });
      return true;
    },

    getTopN(awardId, n) {
      const a = this.getAward(awardId);
      if (!a) return [];
      return [...a.candidates]
        .map((c) => ({ id: c.id, name: c.name, votes: c.votes || 0 }))
        .sort((x, y) => y.votes - x.votes)
        .slice(0, n);
    },

    getTotalVotes(awardId) {
      const a = this.getAward(awardId);
      if (!a) return 0;
      return a.candidates.reduce((s, c) => s + (c.votes || 0), 0);
    }
  };

  SAAStore = CloudStore; // take over from localStorage store
  console.log("SAA cloud store active (Supabase real-time)");
})();
