// The Halcyon — local game database (IndexedDB), with an in-memory fallback
// Stores: meta (key/value), saves, tickets, scenarios, people
window.HalcyonDB = (() => {
  const NAME = 'halcyon', VER = 1;
  let db = null;
  const mem = { meta: new Map(), saves: new Map(), tickets: new Map(), scenarios: new Map(), people: new Map() };
  const keyOf = v => v.uid ?? v.id ?? v.key;

  function open() {
    return new Promise(res => {
      try {
        const rq = indexedDB.open(NAME, VER);
        rq.onupgradeneeded = () => {
          const d = rq.result;
          d.createObjectStore('meta');
          d.createObjectStore('saves', { keyPath: 'id' });
          const t = d.createObjectStore('tickets', { keyPath: 'uid' }); t.createIndex('dept', 'dept'); t.createIndex('saveId', 'saveId');
          const s = d.createObjectStore('scenarios', { keyPath: 'key' }); s.createIndex('dept', 'dept');
          const p = d.createObjectStore('people', { keyPath: 'uid' }); p.createIndex('saveId', 'saveId');
        };
        rq.onsuccess = () => { db = rq.result; res(true); };
        rq.onerror = () => res(false);
        rq.onblocked = () => res(false);
      } catch (e) { res(false); }
    });
  }
  const store = (name, mode = 'readonly') => db.transaction(name, mode).objectStore(name);
  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const safe = async (fn, fallback) => { try { return await fn(); } catch (e) { console.warn('[HalcyonDB]', e); return fallback; } };

  const put = (name, val, key) => safe(async () => {
    if (!db) { mem[name].set(key !== undefined ? key : keyOf(val), val); return; }
    return req(key !== undefined ? store(name, 'readwrite').put(val, key) : store(name, 'readwrite').put(val));
  });
  const get = (name, key) => safe(async () => db ? req(store(name).get(key)) : mem[name].get(key));
  const all = (name, index, value) => safe(async () => {
    if (!db) { const v = [...mem[name].values()]; return index ? v.filter(x => x[index] === value) : v; }
    const s = store(name); return req(index ? s.index(index).getAll(value) : s.getAll());
  }, []);
  const del = (name, key) => safe(async () => db ? req(store(name, 'readwrite').delete(key)) : mem[name].delete(key));
  const clear = name => safe(async () => db ? req(store(name, 'readwrite').clear()) : mem[name].clear());
  const bulkPut = (name, list) => safe(async () => {
    if (!db) { list.forEach(v => mem[name].set(keyOf(v), v)); return; }
    return new Promise((res, rej) => { const t = db.transaction(name, 'readwrite'), s = t.objectStore(name); list.forEach(v => s.put(v)); t.oncomplete = () => res(); t.onerror = () => rej(t.error); });
  });
  const keys = name => safe(async () => db ? req(store(name).getAllKeys()) : [...mem[name].keys()], []);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  async function exportAll() {
    const out = { app: 'the-halcyon', version: VER, exportedAt: new Date().toISOString(), meta: {} };
    for (const k of await keys('meta')) out.meta[k] = await get('meta', k);
    for (const n of ['saves', 'tickets', 'scenarios', 'people']) out[n] = await all(n);
    return out;
  }
  async function importAll(data) {
    if (!data || data.app !== 'the-halcyon') throw new Error('This file is not a Halcyon export.');
    for (const n of ['meta', 'saves', 'tickets', 'scenarios', 'people']) await clear(n);
    for (const [k, v] of Object.entries(data.meta || {})) await put('meta', v, k);
    for (const n of ['saves', 'tickets', 'scenarios', 'people']) if (Array.isArray(data[n])) await bulkPut(n, data[n]);
  }
  return { open, put, get, all, del, clear, bulkPut, uid, exportAll, importAll, get persistent() { return !!db; } };
})();
