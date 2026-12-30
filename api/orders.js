const menu = require("../menu");
const { randomUUID } = require("node:crypto");
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } =
    process.env;
  if (!url || !token)
    return res
      .status(503)
      .json({ error: "Ordering is currently unavailable." });
  let user = req.cookies?.board;
  if (!/^[a-f0-9-]{36}$/.test(user)) {
    user = randomUUID();
    res.setHeader(
      "Set-Cookie",
      "board=" +
        user +
        "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=2592000",
    );
  }
  async function run(command) {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
    });
    const result = await response.json();
    if (!response.ok || result.error) throw Error("Storage error");
    return result.result;
  }
  const key = "mealboard:" + user;
  try {
    if (req.method === "GET")
      return res.json(
        (await run(["LRANGE", key, 0, 49])).map((x) => JSON.parse(x)),
      );
    if (
      req.method !== "POST" ||
      req.headers["content-type"] !== "application/json"
    )
      return res.status(400).json({});
    const cart = req.body;
    if (!cart || Array.isArray(cart) || !Object.keys(cart).length)
      return res.status(400).json({});
    const order = {
      id: randomUUID(),
      created: Date.now(),
      items: [],
      total: 0,
    };
    for (const [id, n] of Object.entries(cart)) {
      const d = menu.find((x) => x.id === id);
      if (!d || !Number.isInteger(n) || n < 1 || n > 20)
        return res.status(400).json({});
      order.items.push({ name: d.name, n });
      order.total += d.price * n;
    }
    await run(["LPUSH", key, JSON.stringify(order)]);
    return res.status(201).json(order);
  } catch {
    return res.status(502).json({});
  }
};
