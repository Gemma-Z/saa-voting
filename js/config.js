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
  SUPABASE_KEY: "" // ← paste anon/publishable key here, then push to go live
};

function saaVoteBase() {
  const host = location.hostname;
  const isLocal = !host || host === "localhost" || host === "127.0.0.1";
  // When viewing via localhost, point QR codes at the LAN IP so phones can reach it
  if (isLocal && SAA_CONFIG.LAN_IP) {
    return "http://" + SAA_CONFIG.LAN_IP + ":" + SAA_CONFIG.LAN_PORT + "/vote.html?award=";
  }
  const dir = location.pathname.replace(/[^/]*$/, "");
  return location.origin + dir + "vote.html?award=";
}
