const $ = (s) => document.querySelector(s),
  icon = (s) => '<i data-lucide="' + s + '"></i>',
  icons = () => lucide.createIcons(),
  money = (p) => "$" + (p / 100).toFixed(2),
  modal = $("dialog"),
  search = $("input");
let dishes = [],
  section = "Menu",
  cat = "All",
  slide = 0,
  sort = 0,
  fast = false,
  cart = JSON.parse(localStorage.cart || "{}"),
  fav = JSON.parse(localStorage.fav || "[]"),
  timer,
  pending = false;
const dish = (id) => dishes.find((d) => d.id === id);
function special(n) {
  slide = (n + 3) % 3;
  let d = dish(["steak", "burger", "pizza"][slide]);
  $("#hero").style.backgroundImage =
    "linear-gradient(90deg,#101c17 0%,#101c17 25%,transparent 76%),url(/" +
    d.id +
    ".jpg)";
  $("#hero").innerHTML =
    `<small>${icon("chef-hat")} CHEF’S SPECIAL</small><h1>${d.name}</h1><p>${d.description}</p><div class="deal">${money(d.price)}<button onclick="add('${d.id}')">${icon("plus")} Add to cart</button></div>
<div class="dots">${[0, 1, 2].map((i) => `<button aria-label="Special ${i + 1}" class="${slide === i ? "on" : ""}" onclick="special(${i})"></button>`).join("")}</div>
<aside>${[-1, 1].map((i) => `<button aria-label="${i < 0 ? "Previous" : "Next"} special" onclick="special(slide+${i})">${icon(i < 0 ? "chevron-left" : "chevron-right")}</button>`).join("")}</aside>`;
  icons();
}
function page(name) {
  section = name;
  cat = "All";
  search.value = "";
  fast = false;
  sort = 0;
  document
    .querySelectorAll("nav button")
    .forEach((b) => b.classList.toggle("active", b.textContent === name));
  $("#hero").hidden = name !== "Menu";
  $("#title").textContent = name === "Menu" ? "Our Menu" : name;
  for (let s of ["label", "#filter", "#cats"])
    $(s).hidden = name === "My Orders";
  if (name === "My Orders") orders();
  else render();
}
function render() {
  $("#filter").className = fast || sort ? "green" : "";
  $("#cats").innerHTML = [
    "All",
    "Mains",
    "Burgers",
    "Pizza",
    "Pasta",
    "Salads",
    "Sides",
    "Desserts",
    "Drinks",
  ]
    .map(
      (c, i) =>
        `<button class="${c === cat ? "green" : ""}" onclick="cat='${c}';render()">${icon(["layout-grid", "beef", "hamburger", "pizza", "utensils", "salad", "popcorn", "cake-slice", "cup-soda"][i])}${c}</button>`,
    )
    .join("");
  let list = dishes.filter(
    (d) =>
      (section === "Menu" || fav.includes(d.id)) &&
      (cat === "All" || cat === d.category) &&
      (!fast || d.time <= 15) &&
      [d.name, d.description, d.category]
        .join(" ")
        .toLowerCase()
        .includes(search.value.trim().toLowerCase()),
  );
  if (sort)
    list.sort((a, b) =>
      sort === 2
        ? b.price - a.price
        : sort === 3
          ? a.time - b.time
          : a.price - b.price,
    );
  $("#grid").innerHTML =
    list
      .map(
        (
          d,
        ) => `<article><button class="photo" onclick="detail('${d.id}')"><img src="/${d.id}.jpg" alt="${d.name}"></button><button aria-label="Favorite ${d.name}" aria-pressed="${fav.includes(d.id)}" class="heart" onclick="like('${d.id}')">${icon("heart")}</button>
<div class="info"><span>${icon("clock")} ${d.time} min</span><h3>${d.name}</h3><p>${d.description}</p><div class="row">${money(d.price)}<button class="green" aria-label="Add ${d.name}" onclick="add('${d.id}')">${icon("plus")}</button></div></div></article>`,
      )
      .join("") ||
    `<p class="wide">${section === "Favorites" && !fav.length ? "Tap a heart on the menu to save a favorite." : "No matching dishes. Try another search or category."}</p>`;
  icons();
}
search.oninput = render;
function like(id) {
  fav = fav.includes(id) ? fav.filter((x) => x !== id) : fav.concat(id);
  localStorage.fav = JSON.stringify(fav);
  render();
}
function show(content) {
  modal.innerHTML =
    '<button aria-label="Close" class="close" onclick="modal.close()">' +
    icon("x") +
    "</button>" +
    content;
  icons();
  modal.showModal();
}
function filters() {
  show(
    `<h2>Filters</h2>Sort by<select>${["Featured", "Price • low to high", "Price • high to low", "Quickest first"].map((s, i) => "<option " + (sort === i ? "selected" : "") + ">" + s + "</option>").join("")}</select><label><input type="checkbox" ${fast ? "checked" : ""}> Ready in 15 minutes or less</label><button class="green full" onclick="sort=$('select').selectedIndex;fast=$('dialog input').checked;modal.close();render()">Apply filters</button>`,
  );
}
function detail(id) {
  let d = dish(id);
  show(
    `<img src="/${id}.jpg" alt=""><h2>${d.name}</h2>${d.time} min<p>${d.description}</p><button class="green full" onclick="modal.close();add('${id}')">Add to cart • ${money(d.price)}</button>`,
  );
}
function save() {
  localStorage.cart = JSON.stringify(cart);
  $("#count").textContent = Object.values(cart).reduce((a, b) => a + b, 0);
}
function toast(msg) {
  clearTimeout(timer);
  $("#toast").textContent = msg;
  timer = setTimeout(() => ($("#toast").textContent = ""), 2500);
}
function add(id, n = 1) {
  if (pending) return;
  if (cart[id] === 20 && n > 0) return toast("Limit of 20 per dish");
  cart[id] = (cart[id] || 0) + n;
  if (!cart[id]) delete cart[id];
  save();
  if (modal.open) bag();
  else toast(dish(id).name + " added to cart");
}
function bag() {
  let total = 0;
  let lines = Object.entries(cart)
    .map(([id, n]) => {
      let d = dish(id);
      total += d.price * n;
      return `<div class="line"><img src="/${id}.jpg" alt=""><div>${d.name}<div class="qty"><button onclick="add('${id}',-1)">−</button>${n}<button ${n === 20 ? "disabled" : ""} onclick="add('${id}')">+</button></div></div>${money(d.price * n)}</div>`;
    })
    .join("");
  show(
    "<h2>Your cart</h2>" +
      (lines
        ? lines +
          `<p>Pickup only · Pay at the restaurant</p><button class="green full" onclick="checkout(this)">Place pickup order • ${money(total)}</button><p id="error"></p>`
        : "<p>Your cart is empty.</p>"),
  );
}
async function checkout(b) {
  if (pending) return;
  pending = true;
  b.disabled = true;
  try {
    let r = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cart),
    });
    if (r.status === 503) {
      b.disabled = false;
      pending = false;
      $("#error").textContent = "Ordering is currently unavailable.";
      return;
    }
    if (!r.ok) throw Error();
    let o = await r.json();
    cart = {};
    save();
    modal.close();
    page("My Orders");
    toast("Pickup order #" + o.id.slice(0, 8) + " placed");
  } catch {
    b.disabled = false;
    if ($("#error"))
      $("#error").textContent =
        "Could not confirm. Check My Orders before retrying.";
  } finally {
    pending = false;
  }
}
async function orders() {
  $("#grid").innerHTML = "Loading…";
  try {
    let r = await fetch("/api/orders"),
      data = await r.json();
    if (r.status === 503 && section === "My Orders") {
      $("#grid").textContent = "Ordering is currently unavailable.";
      return;
    }
    if (section === "My Orders")
      $("#grid").innerHTML =
        data
          .map(
            (o) =>
              `<article class="info wide"><div class="row">Pickup #${o.id.slice(0, 8)} <span>${money(o.total)}</span></div><p>${new Date(o.created).toLocaleString()}</p>${o.items.map((x) => x.n + " × " + x.name).join(", ")}</article>`,
          )
          .join("") || "No orders yet.";
  } catch {
    if (section === "My Orders")
      $("#grid").textContent = "Unable to load orders.";
  }
}
save();
fetch("/api/menu")
  .then((r) => r.json())
  .then((data) => {
    dishes = data;
    special(0);
    page("Menu");
  })
  .catch(() => ($("#grid").textContent = "Menu unavailable. Please refresh."));
