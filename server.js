// LIKE SHOP standalone server — Express + Neon Postgres (pg).
// Without DATABASE_URL it runs on in-memory storage (local test only; data lost on restart).
const express = require("express");
const crypto = require("crypto");
const path = require("path");
const fs = require("fs");
const seed = require("./seed");

const PORT = process.env.PORT || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || "change-me-in-render-env";
const app = express();
app.use(express.json({ limit: "2mb" }));
// Static files: normal layout (public/ folder) OR flat layout (all files in repo root,
// e.g. uploaded from phone GitHub web which flattens folders). Whitelist only —
// never serve server.js/seed.js/package.json/.env from root.
const PUBLIC_DIR = path.join(__dirname, "public");
const hasPublic = fs.existsSync(path.join(PUBLIC_DIR, "index.html"));
if (hasPublic) app.use(express.static(PUBLIC_DIR));
function findStatic(candidates) {
  for (const c of candidates) { const p = path.join(__dirname, c); if (fs.existsSync(p)) return p; }
  return null;
}
const STATIC_ROUTES = {
  "/index.html": ["public/index.html", "index.html"],
  "/admin.html": ["public/admin.html", "admin.html"],
  "/admin.js": ["public/admin.js", "admin.js"],
  "/admin.css": ["public/admin.css", "admin.css"],
  "/app.js": ["public/app.js", "app.js"],
  "/style.css": ["public/style.css", "style.css"],
  "/manifest.webmanifest": ["public/manifest.webmanifest", "manifest.webmanifest"],
  "/sw.js": ["public/sw.js", "sw.js"],
  "/logo.jpg": ["public/logo.jpg", "logo.jpg"],
  "/icon-192.png": ["public/icons/icon-192.png", "icon-192.png", "public/icon-192.png"],
  "/icon-512.png": ["public/icons/icon-512.png", "icon-512.png", "public/icon-512.png"],
  "/icons/icon-192.png": ["public/icons/icon-192.png", "icon-192.png"],
  "/icons/icon-512.png": ["public/icons/icon-512.png", "icon-512.png"],
};
for (const [route, candidates] of Object.entries(STATIC_ROUTES)) {
  app.get(route, (req, res) => {
    const f = findStatic(candidates);
    if (!f) return res.status(404).send("Not found");
    if (route.endsWith(".webmanifest")) res.type("application/manifest+json");
    res.sendFile(f);
  });
}
const INDEX_FILE = () => findStatic(["public/index.html", "index.html"]);
const ADMIN_FILE = () => findStatic(["public/admin.html", "admin.html"]) || INDEX_FILE();

// ---------- storage layer (Postgres jsonb tables, or in-memory fallback) ----------
const TABLES = ["platforms","services","payments","premium","faqs","customers","sessions","orders","funds","reviews","visits","qa","adjustments"];
let pool = null;
const mem = { settings: {} };
TABLES.forEach(t => (mem[t] = []));
const memSeq = {};

async function initDb() {
  if (!process.env.DATABASE_URL) {
    console.warn("[likeshop] DATABASE_URL not set — in-memory mode (data will NOT persist). Set Neon DATABASE_URL in hosting env vars.");
    await seedIfEmpty();
    return;
  }
  const { Pool } = require("pg");
  pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: (process.env.VERCEL || process.env.NETLIFY) ? 1 : 5 });
  for (const t of TABLES)
    await pool.query(`CREATE TABLE IF NOT EXISTS ${t} (id SERIAL PRIMARY KEY, data JSONB NOT NULL)`);
  await pool.query(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`);
  await seedIfEmpty();
}
async function all(t) {
  if (!pool) return mem[t].slice();
  const r = await pool.query(`SELECT id, data FROM ${t} ORDER BY id`);
  return r.rows.map(x => ({ ...x.data, id: x.id }));
}
async function insert(t, data) {
  if (!pool) { memSeq[t] = (memSeq[t] || 0) + 1; const row = { ...data, id: memSeq[t] }; mem[t].push(row); return row; }
  const r = await pool.query(`INSERT INTO ${t} (data) VALUES ($1) RETURNING id`, [JSON.stringify(data)]);
  return { ...data, id: r.rows[0].id };
}
async function update(t, id, patch) {
  const rows = await all(t); const cur = rows.find(r => r.id === Number(id));
  if (!cur) return null;
  const next = { ...cur, ...patch }; delete next.id;
  if (!pool) { const i = mem[t].findIndex(r => r.id === Number(id)); mem[t][i] = { ...next, id: Number(id) }; }
  else await pool.query(`UPDATE ${t} SET data=$1 WHERE id=$2`, [JSON.stringify(next), id]);
  return { ...next, id: Number(id) };
}
async function remove(t, id) {
  if (!pool) mem[t] = mem[t].filter(r => r.id !== Number(id));
  else await pool.query(`DELETE FROM ${t} WHERE id=$1`, [id]);
}
async function getSettings() {
  if (!pool) return { ...seed.settings, ...mem.settings };
  const r = await pool.query(`SELECT key, value FROM settings`);
  const out = { ...seed.settings };
  r.rows.forEach(x => (out[x.key] = x.value));
  return out;
}
async function setSetting(k, v) {
  if (!pool) { mem.settings[k] = String(v); return; }
  await pool.query(`INSERT INTO settings(key,value) VALUES($1,$2) ON CONFLICT(key) DO UPDATE SET value=$2`, [k, String(v)]);
}
async function seedIfEmpty() {
  const existing = await all("platforms");
  if (existing.length) return;
  for (let i = 0; i < seed.platforms.length; i++) {
    const [name, slug, color, services] = seed.platforms[i];
    const p = await insert("platforms", { name, slug, color, sort: i + 1, active: true });
    for (const [sname, rate, minQty, maxQty, tiers, note] of services)
      await insert("services", { platformId: p.id, name: sname, rate, minQty, maxQty, tiers: tiers.map(([m, d]) => ({ minQty: m, discountPct: d })), note, active: true });
  }
  for (const [name, number, kind] of seed.payments) await insert("payments", { name, number, kind, active: true });
  for (const [title, description, priceLabel, action] of seed.premium)
    await insert("premium", { title, description, priceLabel, action, active: true });
  for (const [question, answer] of seed.faqs) await insert("faqs", { question, answer });
  for (const [k, v] of Object.entries(seed.settings)) await setSetting(k, v);
  console.log("[likeshop] catalog seeded: 18 platforms / 46 services");
}

// ---------- helpers ----------
const hash = s => crypto.createHash("sha256").update(SESSION_SECRET + ":" + s).digest("hex");
const token = () => crypto.randomBytes(24).toString("hex");
const now = () => new Date().toISOString();
const orderId = () => "LS-" + crypto.randomBytes(3).toString("hex").toUpperCase();
function priceFor(svc, qty) {
  let pct = 0;
  for (const t of svc.tiers || []) if (qty >= t.minQty) pct = Math.max(pct, t.discountPct);
  const gross = (svc.rate * qty) / 1000;
  return { amount: Math.round(gross * (1 - pct / 100)), discountPct: pct };
}
function cookies(req) {
  const out = {};
  (req.headers.cookie || "").split(";").forEach(c => { const [k, ...v] = c.trim().split("="); if (k) out[k] = decodeURIComponent(v.join("=")); });
  return out;
}
function setCookie(res, name, val, days) {
  res.setHeader("Set-Cookie", `${name}=${encodeURIComponent(val)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${days * 86400}`);
}
async function currentCustomer(req) {
  const t = cookies(req).ls_session; if (!t) return null;
  const s = (await all("sessions")).find(x => x.tokenHash === hash(t) && x.expires > Date.now());
  if (!s) return null;
  const c = (await all("customers")).find(x => x.id === s.customerId);
  return c && !c.blocked ? c : null;
}
const pubCustomer = c => c && ({ id: c.id, name: c.name, mobile: c.mobile, balance: c.balance || 0, avatar: c.avatar || "" });
async function adminPinHash() {
  const s = await getSettings();
  if (s._admin_pin_hash) return s._admin_pin_hash;
  if (process.env.ADMIN_PIN) return hash("pin:" + process.env.ADMIN_PIN);
  if (process.env.ADMIN_PIN_HASH) return process.env.ADMIN_PIN_HASH;
  return null;
}
let pinFails = { count: 0, lockUntil: 0 }; // per-instance only (serverless: lock may reset on cold start)
async function createAdminSession(res) {
  const t = token();
  await insert("sessions", { admin: true, customerId: null, tokenHash: hash(t), expires: Date.now() + 12 * 36e5 });
  setCookie(res, "ls_admin", t, 1);
}
async function isAdmin(req) {
  const t = cookies(req).ls_admin; if (!t) return false;
  const s = (await all("sessions")).find(x => x.admin && x.tokenHash === hash(t) && x.expires > Date.now());
  return !!s;
}
const needAdmin = async (req, res, next) => {
  try { return (await isAdmin(req)) ? next() : res.status(401).json({ error: "Admin login lagbe" }); }
  catch (e) { console.error(e); return res.status(500).json({ error: "Server error" }); }
};
const wrap = fn => (req, res) => fn(req, res).catch(e => { console.error(e); res.status(500).json({ error: "Server error" }); });
const masked = name => { const p = String(name || "Customer").trim().split(/\s+/); return p[0] + (p[1] ? " " + p[1][0] + "***" : " ***"); };

// Serverless (Vercel): init DB lazily once per instance before API/admin requests.
let initPromise = null;
function ensureInit() {
  if (!initPromise) initPromise = initDb().catch(e => { initPromise = null; throw e; });
  return initPromise;
}
app.use((req, res, next) => {
  if (!req.path.startsWith("/api/")) return next();
  ensureInit().then(() => next()).catch(e => { console.error(e); res.status(500).json({ error: "Database init failed" }); });
});

// ---------- public API ----------
app.get("/api/home", wrap(async (req, res) => {
  const [platforms, services, premium, faqs, payments, settings, reviews, orders] = await Promise.all(
    ["platforms","services","premium","faqs","payments"].map(all).concat([getSettings(), all("reviews"), all("orders")]));
  const activeP = platforms.filter(p => p.active !== false).sort((a, b) => (a.sort || 0) - (b.sort || 0));
  res.json({
    platforms: activeP.map(p => {
      const sv = services.filter(s => s.platformId === p.id && s.active !== false);
      return { ...p, serviceCount: sv.length, startingRate: sv.length ? Math.min(...sv.map(s => s.rate)) : 0,
               tags: sv.slice(0, 4).map(s => s.name.replace(p.name + " ", "")) };
    }),
    premium: premium.filter(x => x.active !== false),
    faqs, payments: payments.filter(x => x.active !== false),
    settings: Object.fromEntries(Object.entries(settings).filter(([k]) => !k.startsWith("_"))),
    reviews: reviews.filter(r => r.status === "approved").slice(-12).reverse(),
    liveOrders: orders.slice(-10).reverse().map(publicOrder),
  });
}));
function publicOrder(o) {
  return { orderId: o.orderId, name: masked(o.name), platform: o.platformName, service: o.serviceName,
           quantity: o.quantity, quantityLabel: o.quantityLabel || "", amount: o.amount, status: o.status, createdAt: o.createdAt };
}
app.get("/api/catalog", wrap(async (req, res) => {
  const [platforms, services, qa] = await Promise.all([all("platforms"), all("services"), all("qa")]);
  res.json({ platforms: platforms.filter(p => p.active !== false).map(p => ({
    ...p, services: services.filter(s => s.platformId === p.id && s.active !== false) })),
    qa: qa.filter(q => q.active !== false) });
}));
app.post("/api/visit", wrap(async (req, res) => {
  await insert("visits", { visitor: String(req.body.visitor || "anon").slice(0, 64), at: now() });
  res.json({ ok: true });
}));
app.get("/api/track/:id", wrap(async (req, res) => {
  const o = (await all("orders")).find(x => x.orderId === req.params.id.trim().toUpperCase());
  if (!o) return res.status(404).json({ error: "Order ID pawa jayni" });
  res.json({ orderId: o.orderId, service: o.serviceName, platform: o.platformName, quantity: o.quantity, quantityLabel: o.quantityLabel || "", amount: o.amount, status: o.status, createdAt: o.createdAt });
}));

// ---------- customer auth / wallet ----------
app.post("/api/register", wrap(async (req, res) => {
  const { name, mobile, password } = req.body;
  if (!name || !/^01[3-9]\d{8}$/.test(String(mobile || "")) || String(password || "").length < 4)
    return res.status(400).json({ error: "Naam, sothik mobile (01XXXXXXXXX) ar 4+ character password din" });
  const customers = await all("customers");
  if (customers.some(c => c.mobile === mobile)) return res.status(400).json({ error: "Ei mobile diye account ache, login korun" });
  const c = await insert("customers", { name, mobile, passHash: hash("pw:" + password), balance: 0, blocked: false, avatar: "", createdAt: now() });
  const t = token();
  await insert("sessions", { customerId: c.id, tokenHash: hash(t), expires: Date.now() + 30 * 864e5 });
  setCookie(res, "ls_session", t, 30);
  res.json({ customer: pubCustomer(c) });
}));
app.post("/api/login", wrap(async (req, res) => {
  const { mobile, password } = req.body;
  const c = (await all("customers")).find(x => x.mobile === mobile && x.passHash === hash("pw:" + password));
  if (!c) return res.status(401).json({ error: "Mobile ba password bhul" });
  if (c.blocked) return res.status(403).json({ error: "Account block kora hoyeche, WhatsApp-e jogajog korun" });
  const t = token();
  await insert("sessions", { customerId: c.id, tokenHash: hash(t), expires: Date.now() + 30 * 864e5 });
  setCookie(res, "ls_session", t, 30);
  res.json({ customer: pubCustomer(c) });
}));
app.post("/api/logout", (req, res) => { setCookie(res, "ls_session", "", 0); res.json({ ok: true }); });
app.get("/api/me", wrap(async (req, res) => res.json({ customer: pubCustomer(await currentCustomer(req)) })));
app.post("/api/avatar", wrap(async (req, res) => {
  const c = await currentCustomer(req); if (!c) return res.status(401).json({ error: "Login korun" });
  const avatar = String(req.body.avatar || "");
  if (avatar.length > 400000) return res.status(400).json({ error: "Chhobi beshi boro" });
  await update("customers", c.id, { avatar });
  res.json({ ok: true });
}));
app.get("/api/myorders", wrap(async (req, res) => {
  const c = await currentCustomer(req); if (!c) return res.status(401).json({ error: "Login korun" });
  res.json({ orders: (await all("orders")).filter(o => o.customerId === c.id).reverse() });
}));
app.get("/api/wallet", wrap(async (req, res) => {
  const c = await currentCustomer(req); if (!c) return res.status(401).json({ error: "Login korun" });
  const [funds, orders, adjs] = await Promise.all([all("funds"), all("orders"), all("adjustments")]);
  const myFunds = funds.filter(f => f.customerId === c.id);
  const history = [
    ...myFunds.map(f => ({ type: "deposit", id: f.id, amount: f.amount, fee: f.fee || 0, status: f.status, method: f.method, trxId: f.trxId, at: f.createdAt })),
    ...orders.filter(o => o.customerId === c.id && o.payMethod === "wallet").map(o => ({ type: "order", amount: -o.amount, status: o.status, method: "Wallet", trxId: o.orderId, at: o.createdAt })),
    ...adjs.filter(a => a.customerId === c.id).map(a => ({ type: "adjustment", amount: a.amount, status: a.reason || "", method: "Admin", trxId: "", at: a.createdAt })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  res.json({ balance: c.balance || 0,
    totalAdded: myFunds.filter(f => f.status === "approved").reduce((s, f) => s + f.amount, 0),
    pending: myFunds.filter(f => f.status === "pending").reduce((s, f) => s + f.amount, 0),
    history });
}));
app.post("/api/addfunds", wrap(async (req, res) => {
  const c = await currentCustomer(req); if (!c) return res.status(401).json({ error: "Add Funds korte login korun" });
  const amount = Number(req.body.amount), { method, trxId } = req.body;
  if (!(amount > 0) || !method || !String(trxId || "").trim()) return res.status(400).json({ error: "Amount, method ar Transaction ID din" });
  const settings = await getSettings();
  const fee = Math.round(amount * (Number(settings.fund_fee_pct) || 0) / 100);
  const f = await insert("funds", { customerId: c.id, name: c.name, mobile: c.mobile, amount, fee, total: amount + fee,
    method, trxId: String(trxId).trim(), status: "pending", createdAt: now() });
  res.json({ fund: f });
}));

// ---------- orders ----------
// Fixed-price premium packages shown on the homepage (exact design prices).
// Server-side whitelist: amount/quantity can never be set by the client.
const PACKAGES = {
  "fb-followers-1000":   { platformName: "Facebook", serviceName: "Facebook Followers — 1,000", quantity: 1000, quantityLabel: "1,000 Followers", amount: 50 },
  "fb-followers-10000":  { platformName: "Facebook", serviceName: "Facebook Followers — 10,000", quantity: 10000, quantityLabel: "10,000 Followers", amount: 500 },
  "fb-followers-20000":  { platformName: "Facebook", serviceName: "Facebook Followers — 20,000 + 5,000 FREE", quantity: 25000, quantityLabel: "20,000 Followers + 5,000 Followers FREE", amount: 900 },
  "fb-followers-40000":  { platformName: "Facebook", serviceName: "Facebook Followers — 40,000 + 10,000 FREE", quantity: 50000, quantityLabel: "40,000 Followers + 10,000 Followers FREE", amount: 1800 },
  "fb-followers-50000":  { platformName: "Facebook", serviceName: "Facebook Followers — 50,000", quantity: 50000, quantityLabel: "50,000 Followers", amount: 2300 },
  "fb-followers-100000": { platformName: "Facebook", serviceName: "Facebook Followers — 100,000", quantity: 100000, quantityLabel: "100,000 Followers", amount: 4500 },
  "fb-growth-package":   { platformName: "Facebook", serviceName: "Facebook Growth Package (Complete)", quantity: 1, quantityLabel: "সম্পূর্ণ প্যাকেজ", amount: 1700 },
  "ig-views-1000000":    { platformName: "Instagram", serviceName: "Instagram Video Views — 1,000,000", quantity: 1000000, quantityLabel: "1,000,000 Views", amount: 980 },
  "fb-views-1000":       { platformName: "Facebook", serviceName: "Facebook Video Views — 1,000", quantity: 1000, quantityLabel: "1,000 Views", amount: 5 },
};
app.post("/api/orders", wrap(async (req, res) => {
  const { serviceId, packageKey, quantity, link, name, mobile, payMethod, trxId } = req.body;
  if (!String(link || "").trim() || !String(name || "").trim() || !/^01[3-9]\d{8}$/.test(String(mobile || "")))
    return res.status(400).json({ error: "Link, naam ar sothik mobile din" });
  let platformName, serviceName, qty, quantityLabel = "", amount, discountPct = 0, svcId = null;
  const pkg = packageKey ? PACKAGES[packageKey] : null;
  if (packageKey && !pkg) return res.status(400).json({ error: "Package pawa jayni" });
  if (pkg) {
    ({ platformName, serviceName, quantity: qty, quantityLabel, amount } = pkg);
  } else {
    const svc = (await all("services")).find(x => x.id === Number(serviceId) && x.active !== false);
    if (!svc) return res.status(400).json({ error: "Service pawa jayni" });
    qty = Number(quantity);
    if (!(qty >= svc.minQty && qty <= svc.maxQty)) return res.status(400).json({ error: `Quantity ${svc.minQty}–${svc.maxQty} er moddhe din` });
    const platform = (await all("platforms")).find(x => x.id === svc.platformId);
    platformName = platform ? platform.name : "";
    serviceName = svc.name; svcId = svc.id;
    ({ amount, discountPct } = priceFor(svc, qty));
  }
  const customer = await currentCustomer(req);
  let status = "pending", method = payMethod || "bKash";
  if (method === "wallet") {
    if (!customer) return res.status(401).json({ error: "Wallet payment-e login lagbe" });
    if ((customer.balance || 0) < amount) return res.status(400).json({ error: "Wallet balance kom, Add Funds korun" });
    await update("customers", customer.id, { balance: customer.balance - amount });
    status = "confirmed";
  } else if (["bkash","nagad","rocket","upay"].includes(String(method).toLowerCase())
             && !String(trxId || "").trim()) {
    return res.status(400).json({ error: "Payment kore Transaction ID din" });
  }
  const o = await insert("orders", { orderId: orderId(), customerId: customer ? customer.id : null,
    name: String(name).trim(), mobile, link: String(link).trim(), platformName,
    serviceId: svcId, packageKey: packageKey || "", serviceName, quantity: qty, quantityLabel,
    amount, discountPct, payMethod: method,
    trxId: method === "wallet" ? "" : String(trxId || "").trim(), status, createdAt: now() });
  res.json({ order: o });
}));
app.post("/api/reviews", wrap(async (req, res) => {
  const { name, stars, service, text, orderId: oid } = req.body;
  if (!String(name || "").trim() || !String(text || "").trim() || !(stars >= 1 && stars <= 5))
    return res.status(400).json({ error: "Naam, star ar review lekha din" });
  let verified = false;
  if (oid) verified = (await all("orders")).some(o => o.orderId === String(oid).trim().toUpperCase());
  const r = await insert("reviews", { name: String(name).trim(), stars: Number(stars), service: service || "",
    text: String(text).trim(), orderId: oid || "", verified, status: "pending", createdAt: now() });
  res.json({ review: r });
}));

// ---------- admin ----------
app.get("/api/admin/state", wrap(async (req, res) =>
  res.json({ hasPin: !!(await adminPinHash()), loggedIn: await isAdmin(req) })));
app.post("/api/admin/setpin", wrap(async (req, res) => {
  if (await adminPinHash()) return res.status(400).json({ error: "PIN already set ache" });
  const pin = String(req.body.pin || "");
  if (!/^\d{4,6}$/.test(pin)) return res.status(400).json({ error: "4-6 songkhar PIN din" });
  await setSetting("_admin_pin_hash", hash("pin:" + pin));
  await createAdminSession(res);
  res.json({ ok: true });
}));
app.post("/api/admin/login", wrap(async (req, res) => {
  if (Date.now() < pinFails.lockUntil) return res.status(429).json({ error: "15 minute lock — pore try korun" });
  const pinHash = await adminPinHash();
  if (!pinHash) return res.status(400).json({ error: "Age PIN set korun", needSetPin: true });
  if (hash("pin:" + String(req.body.pin || "")) !== pinHash) {
    if (++pinFails.count >= 5) { pinFails = { count: 0, lockUntil: Date.now() + 15 * 6e4 }; }
    return res.status(401).json({ error: "Bhul PIN" });
  }
  pinFails.count = 0;
  await createAdminSession(res);
  res.json({ ok: true });
}));
app.post("/api/admin/logout", (req, res) => { setCookie(res, "ls_admin", "", 0); res.json({ ok: true }); });
app.post("/api/admin/changepin", needAdmin, wrap(async (req, res) => {
  const pin = String(req.body.pin || "");
  if (!/^\d{4,6}$/.test(pin)) return res.status(400).json({ error: "4-6 songkhar PIN din" });
  await setSetting("_admin_pin_hash", hash("pin:" + pin));
  res.json({ ok: true });
}));
app.get("/api/admin/data", needAdmin, wrap(async (req, res) => {
  const [platforms, services, payments, premium, faqs, customers, orders, funds, reviews, visits, qa, settings] =
    await Promise.all(["platforms","services","payments","premium","faqs","customers","orders","funds","reviews","visits","qa"].map(all).concat([getSettings()]));
  const day = 864e5, t = Date.now();
  const revenue = orders.filter(o => ["confirmed","processing","completed"].includes(o.status)).reduce((s, o) => s + o.amount, 0);
  res.json({
    analytics: {
      visitors: new Set(visits.map(v => v.visitor)).size, pageViews: visits.length,
      visitors7d: new Set(visits.filter(v => t - Date.parse(v.at) < 7 * day).map(v => v.visitor)).size,
      customers: customers.length, orders: orders.length, revenue,
      pendingOrders: orders.filter(o => o.status === "pending").length,
      pendingFunds: funds.filter(f => f.status === "pending").length,
      byStatus: orders.reduce((m, o) => (m[o.status] = (m[o.status] || 0) + 1, m), {}),
      topServices: Object.entries(orders.reduce((m, o) => (m[o.serviceName] = (m[o.serviceName] || 0) + 1, m), {}))
        .sort((a, b) => b[1] - a[1]).slice(0, 5),
    },
    platforms, services, payments, premium, faqs, funds: funds.slice().reverse(),
    reviews: reviews.slice().reverse(), qa,
    orders: orders.slice().reverse(),
    customers: customers.map(c => ({ ...pubCustomer(c), blocked: !!c.blocked, createdAt: c.createdAt,
      orderCount: orders.filter(o => o.customerId === c.id).length,
      spent: orders.filter(o => o.customerId === c.id).reduce((s, o) => s + o.amount, 0) })),
    settings: Object.fromEntries(Object.entries(settings).filter(([k]) => !k.startsWith("_"))),
  });
}));
app.post("/api/admin/order-status", needAdmin, wrap(async (req, res) => {
  const o = (await all("orders")).find(x => x.id === Number(req.body.id));
  if (!o) return res.status(404).json({ error: "Order nai" });
  const status = req.body.status;
  if (status === "cancelled" && o.payMethod === "wallet" && o.status !== "cancelled" && o.customerId) {
    const c = (await all("customers")).find(x => x.id === o.customerId);
    if (c) await update("customers", c.id, { balance: (c.balance || 0) + o.amount });
  }
  res.json({ order: await update("orders", o.id, { status }) });
}));
app.post("/api/admin/order-delete", needAdmin, wrap(async (req, res) => { await remove("orders", req.body.id); res.json({ ok: true }); }));
app.post("/api/admin/fund-review", needAdmin, wrap(async (req, res) => {
  const f = (await all("funds")).find(x => x.id === Number(req.body.id));
  if (!f || f.status !== "pending") return res.status(400).json({ error: "Pending fund nai" });
  if (req.body.approve) {
    const c = (await all("customers")).find(x => x.id === f.customerId);
    if (c) await update("customers", c.id, { balance: (c.balance || 0) + f.amount });
  }
  res.json({ fund: await update("funds", f.id, { status: req.body.approve ? "approved" : "rejected" }) });
}));
app.post("/api/admin/review-status", needAdmin, wrap(async (req, res) =>
  res.json({ review: await update("reviews", req.body.id, { status: req.body.status }) })));
app.post("/api/admin/review-add", needAdmin, wrap(async (req, res) => {
  const { name, stars, service, text } = req.body;
  res.json({ review: await insert("reviews", { name, stars: Number(stars) || 5, service: service || "", text, verified: false, status: "approved", createdAt: now() }) });
}));
app.post("/api/admin/customer-adjust", needAdmin, wrap(async (req, res) => {
  const c = (await all("customers")).find(x => x.id === Number(req.body.id));
  if (!c) return res.status(404).json({ error: "Customer nai" });
  const amount = Number(req.body.amount) || 0;
  await update("customers", c.id, { balance: (c.balance || 0) + amount });
  await insert("adjustments", { customerId: c.id, amount, reason: req.body.reason || "", createdAt: now() });
  res.json({ ok: true });
}));
app.post("/api/admin/customer-block", needAdmin, wrap(async (req, res) =>
  res.json({ ok: true, customer: pubCustomer(await update("customers", req.body.id, { blocked: !!req.body.blocked })) })));
// generic CRUD for catalog/content tables
for (const t of ["platforms","services","premium","faqs","payments","qa"]) {
  app.post(`/api/admin/${t}`, needAdmin, wrap(async (req, res) => {
    const { id, ...data } = req.body;
    res.json({ row: id ? await update(t, id, data) : await insert(t, data) });
  }));
  app.post(`/api/admin/${t}/delete`, needAdmin, wrap(async (req, res) => { await remove(t, req.body.id); res.json({ ok: true }); }));
}
app.post("/api/admin/settings", needAdmin, wrap(async (req, res) => {
  for (const [k, v] of Object.entries(req.body || {}))
    if (!k.startsWith("_")) await setSetting(k, v);
  res.json({ ok: true });
}));

// SPA routes: /admin opens admin panel directly (/admin)
app.get("/", (req, res) => res.sendFile(INDEX_FILE()));
app.get(["/admin", "/admin/"], (req, res) => res.sendFile(ADMIN_FILE()));
app.get("*", (req, res) => {
  if (req.path.startsWith("/api/")) return res.status(404).json({ error: "Not found" });
  res.sendFile(INDEX_FILE());
});

module.exports = app;
// Listen only when run directly (Render/local). Serverless (Vercel/Netlify
// function) just requires the app; DB init is lazy via ensureInit middleware.
if (require.main === module) {
  ensureInit().then(() => app.listen(PORT, () => console.log(`[likeshop] listening on :${PORT} db=${pool ? "postgres" : "memory"}`)))
    .catch(e => { console.error(e); process.exit(1); });
}
