// ============================================================
// Deployment config
// LAN_IP: your Mac's Wi-Fi IP for local demo — phones on the SAME
//         Wi-Fi can scan the QR and vote.
// After deploying to Vercel, QR codes automatically use the live
// domain (see saaVoteBase below).
// If your Wi-Fi changes, update LAN_IP (run: ipconfig getifaddr en0)
// ============================================================

const SAA_CONFIG = {
  LAN_IP: "192.168.11.149",
  LAN_PORT: 3005,

  // Supabase cloud (fills in when anon key is provided)
  SUPABASE_URL: "https://nqstwgixaiyyquhsmmuc.supabase.co",
  SUPABASE_KEY: "sb_publishable_t3yeM1bOtAZ2jF2ZNl9lAg_otRowaVT"
};

function saaVoteBase() {
  const host = location.hostname;
  const isLocal = !host || host === "localhost" || host === "127.0.0.1";
  if (isLocal && SAA_CONFIG.LAN_IP) {
    return "http://" + SAA_CONFIG.LAN_IP + ":" + SAA_CONFIG.LAN_PORT + "/vote4.html?award=";
  }
  const dir = location.pathname.replace(/[^/]*$/, "");
  return location.origin + dir + "vote4.html?award=";
}

// Defensive: unregister any stale service workers from earlier experiments
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); });
}
