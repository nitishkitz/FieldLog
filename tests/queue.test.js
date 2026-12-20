const test = require("node:test");
const assert = require("node:assert/strict");
const { createQueue } = require("../queue");

function fixture() {
  let raw,
    time = 1000,
    rows,
    calls = 0;
  const storage = {
    getItem: async () => raw,
    setItem: async (k, v) => {
      raw = v;
    },
  };
  const boot = (
    send = async () => {
      calls++;
    },
  ) =>
    createQueue(
      storage,
      send,
      (v) => {
        rows = v;
      },
      () => time,
    );
  return {
    boot,
    storage,
    rows: () => rows,
    calls: () => calls,
    advance: (ms) => (time += ms),
  };
}
const run = (q, online = true) =>
  q.drain(
    () => online,
    () => {},
  );

test("offline save survives restart and successful sync is skipped on next pass", async () => {
  const f = fixture(),
    q = f.boot();
  await q.add({ shop: "Market" });
  await run(q, false);
  assert.equal(f.calls(), 0);
  const next = f.boot();
  await next.load();
  assert.equal(f.rows()[0].shop, "Market");
  await run(next);
  await run(next);
  assert.equal(f.calls(), 1);
  assert.ok(f.rows()[0].synced);
});
test("retry deadline survives restart", async () => {
  const f = fixture(),
    q = f.boot(async () => {
      throw Error("offline");
    });
  await q.add({ shop: "Stores" });
  await run(q);
  const next = f.boot();
  await next.load();
  f.advance(4999);
  await run(next);
  assert.equal(f.calls(), 0);
  f.advance(1);
  await run(next);
  assert.equal(f.calls(), 1);
});
test("overlapping sync and save preserve new visit and send old one once", async () => {
  let release,
    count = 0;
  const f = fixture(),
    q = f.boot(() => {
      count++;
      return new Promise((resolve) => (release = resolve));
    });
  await q.add({ shop: "A" });
  const first = run(q);
  await run(q);
  await q.add({ shop: "B" });
  release();
  await first;
  assert.equal(count, 1);
  assert.deepEqual(
    f.rows().map((v) => [v.shop, !!v.synced]),
    [
      ["B", false],
      ["A", true],
    ],
  );
});
test("storage failure never publishes an unsaved visit", async () => {
  const f = fixture(),
    q = f.boot();
  await q.load();
  f.storage.setItem = async () => {
    throw Error("full");
  };
  await assert.rejects(q.add({ shop: "A" }));
  assert.deepEqual(f.rows(), []);
});

test("photo reference and visit ID survive a failed upload and restart", async () => {
  const f = fixture();
  let first;
  const q = f.boot(async (row) => {
    first = row;
    throw Error("server offline");
  });
  await q.add({ shop: "City Mart", photo: "file:///documents/shop.jpg" });
  await run(q);
  let sent;
  const reopened = f.boot(async (row) => {
    sent = row;
  });
  await reopened.load();
  await reopened.drain(
    () => true,
    () => {},
    true,
  );
  assert.equal(sent.id, first.id);
  assert.equal(sent.photo, "file:///documents/shop.jpg");
  assert.ok(f.rows()[0].synced);
});
