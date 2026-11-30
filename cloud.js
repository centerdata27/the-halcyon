// The Halcyon — optional cloud database (Supabase): shared ticket history and leaderboard.
// Turns itself on only when config.js has a Supabase URL and anon key.
window.HalcyonCloud = (() => {
  const cfg = window.HALCYON_CLOUD || {};
  const configured = !!(cfg.url && cfg.anonKey);
  let sb = null, ready = false, error = '';
  const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.appendChild(s); });

  async function init() {
    if (!configured) return false;
    try {
      if (!window.supabase) await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js');
      sb = window.supabase.createClient(cfg.url, cfg.anonKey, { auth: { persistSession: false } });
      const { error: e } = await sb.from('leaderboard').select('player_name').limit(1);
      if (e) throw e;
      ready = true; return true;
    } catch (e) { error = e.message || String(e); ready = false; return false; }
  }
  async function addTicket(rec, player) {
    if (!ready) return false;
    try {
      const { error: e } = await sb.from('tickets').insert({
        player_name: String(player || 'Player').slice(0, 40), dept: rec.dept, ticket_ref: rec.id, scenario_key: rec.key,
        title: rec.title, category: rec.cat, priority: rec.p, vip: !!rec.vip, minutes: rec.mins,
        in_sla: rec.inSla, first_time: rec.firstTime, automated: rec.auto });
      if (e) throw e; return true;
    } catch (e) { error = e.message || String(e); return false; }
  }
  async function leaderboard(dept) {
    if (!ready) return [];
    try {
      let q = sb.from('leaderboard').select('*').order('score', { ascending: false }).limit(20);
      if (dept) q = q.eq('dept', dept);
      const { data, error: e } = await q; if (e) throw e; return data || [];
    } catch (e) { error = e.message || String(e); return []; }
  }
  return { init, addTicket, leaderboard, get configured() { return configured; }, get ready() { return ready; }, get error() { return error; } };
})();
