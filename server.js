const { DatabaseSync } = require("node:sqlite"),
  http = require("node:http"),
  fs = require("node:fs");
const menu = require("./menu");
const db = new DatabaseSync(process.env.DB_FILE || "restaurant.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, customer TEXT, created INTEGER, items TEXT, total INTEGER)",
);
const files = {
  "/": "index.html",
  "/recipes.html": "recipes.html",
  "/image/food-background.png": "image/food-background.png",
  "/icons.js": "node_modules/lucide/dist/umd/lucide.min.js",
};
for (const font of ["fraunces", "dm-sans"])
  for (const weight of [400, 600, 700])
    files["/" + font + weight + ".woff2"] =
      "node_modules/@fontsource/" +
      font +
      "/files/" +
      font +
      "-latin-" +
      weight +
      "-normal.woff2";
for (const f of fs.readdirSync("public")) files["/" + f] = "public/" + f;
const server = http
  .createServer(async (req, res) => {
    const url = req.url.split("?")[0];
    function json(data, status = 200) {
      res.writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(data));
    }
    try {
      if (req.method === "GET" && Object.hasOwn(files, url)) {
        const file = files[url];
        res.setHeader(
          "Content-Type",
          {
            html: "text/html; charset=utf-8",
            js: "text/javascript",
            css: "text/css",
            jpg: "image/jpeg",
            png: "image/png",
            woff2: "font/woff2",
          }[file.split(".").pop()],
        );
        return res.end(fs.readFileSync(file));
      }
      if (url === "/api/menu") return json(menu);
      if (url !== "/api/orders") return json({}, 404);
      let customer = req.headers.cookie?.match(
        /(?:^|; )board=([a-f0-9-]{36})(?:;|$)/,
      )?.[1];
      if (!customer) {
        customer = crypto.randomUUID();
        res.setHeader(
          "Set-Cookie",
          "board=" +
            customer +
            "; Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000",
        );
      }
      if (req.method === "GET")
        return json(
          db
            .prepare(
              "SELECT id,created,items,total FROM orders WHERE customer=? ORDER BY created DESC LIMIT 50",
            )
            .all(customer)
            .map((o) => ({ ...o, items: JSON.parse(o.items) })),
        );
      if (
        req.method !== "POST" ||
        req.headers["content-type"] !== "application/json"
      )
        return json({}, 400);
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 4096) return json({}, 413);
      }
      const cart = JSON.parse(body);
      if (!cart || Array.isArray(cart) || !Object.keys(cart).length)
        return json({}, 400);
      let total = 0,
        items = [];
      for (const [id, n] of Object.entries(cart)) {
        const dish = menu.find((d) => d.id === id);
        if (!dish || !Number.isInteger(n) || n < 1 || n > 20)
          return json({}, 400);
        items.push({ name: dish.name, n });
        total += dish.price * n;
      }
      const id = crypto.randomUUID();
      db.prepare("INSERT INTO orders VALUES(?,?,?,?,?)").run(
        id,
        customer,
        Date.now(),
        JSON.stringify(items),
        total,
      );
      json({ id, total }, 201);
    } catch (e) {
      if (e instanceof SyntaxError) return json({}, 400);
      console.error(e);
      json({}, 500);
    }
  })
  .listen(process.env.PORT || 3000);
module.exports = server;
