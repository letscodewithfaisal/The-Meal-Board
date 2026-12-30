const test = require("node:test"),
  assert = require("node:assert/strict");
test("orders validate quantities, calculate totals and isolate history", async (t) => {
  process.env.PORT = "0";
  process.env.DB_FILE = ":memory:";
  const server = require("./server");
  t.after(() => server.close());
  await require("events").once(server, "listening");
  const url = "http://localhost:" + server.address().port + "/api/orders";
  const submit = (cart) =>
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cart),
    });
  for (const cart of [
    {},
    { burger: -1 },
    { burger: 21 },
    { burger: 1.2 },
    { unknown: 1 },
    { burger: 1, total: 0 },
  ])
    assert.equal((await submit(cart)).status, 400);
  const r = await submit({ burger: 2, pizza: 1 });
  assert.equal(r.status, 201);
  assert.equal((await r.json()).total, 5100);
  const cookie = r.headers.get("set-cookie").split(";")[0];
  assert.equal(
    (await (await fetch(url, { headers: { cookie } })).json()).length,
    1,
  );
  assert.deepEqual(await (await fetch(url)).json(), []);
});
