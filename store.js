// Everything is kept in IndexedDB in this browser.
const db = new Promise((ok, fail) => {
  const r = indexedDB.open('faust-notebook', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => fail(r.error);
});
const tx = async (mode, fn) => {
  const d = await db;
  return new Promise((ok, fail) => {
    const t = d.transaction('kv', mode), r = fn(t.objectStore('kv'));
    t.oncomplete = () => ok(r.result);
    t.onerror = t.onabort = () => fail(t.error);
  });
};
export const cacheGet = key => tx('readonly', s => s.get(key));
export const cacheSet = (key, value) => tx('readwrite', s => s.put(value, key));
