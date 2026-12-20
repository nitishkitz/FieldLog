const key = "fieldlog.visits.v1";

// One writer serializes storage changes. Network waits never hold this lock.
function createQueue(storage, send, publish, now = Date.now) {
  let rows = [],
    writes = Promise.resolve(),
    busy = false;
  function update(transform) {
    const operation = writes.then(async () => {
      const next = transform(rows);
      await storage.setItem(key, JSON.stringify(next));
      rows = next;
      publish(rows);
    });
    writes = operation.catch(() => {});
    return operation;
  }
  async function load() {
    rows = JSON.parse((await storage.getItem(key)) ?? "[]");
    if (!Array.isArray(rows)) throw Error("Invalid visit store");
    publish(rows);
  }
  function add(fields) {
    const time = now();
    const id = time + "-" + Math.random().toString(36).slice(2);
    return update((list) => [
      { ...fields, time, id, attempts: 0, due: 0 },
      ...list,
    ]);
  }
  async function drain(online, active, force = false) {
    if (busy || !online()) return;
    busy = true;
    try {
      for (const row of rows) {
        if (!online()) break;
        if (row.synced || (!force && row.due > now())) continue;
        active(row.id);
        let patch;
        try {
          await send(row);
          patch = { synced: true };
        } catch {
          const delay = Math.min(60000, 5000 * 2 ** row.attempts);
          patch = { attempts: row.attempts + 1, due: now() + delay };
        }
        await update((list) =>
          list.map((v) => (v.id === row.id ? { ...v, ...patch } : v)),
        );
      }
    } finally {
      active(null);
      busy = false;
    }
  }
  return { load, add, drain };
}
module.exports = { createQueue };
