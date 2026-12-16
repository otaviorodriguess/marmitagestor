const express = require("express"),
  { rateLimit } = require("express-rate-limit"),
  { DatabaseSync } = require("node:sqlite");
const {
  randomBytes,
  scrypt,
  timingSafeEqual,
  createHash,
} = require("node:crypto");
const db = new DatabaseSync(
  process.env.MARMITA_DB || __dirname + "/marmita.sqlite",
);
db.exec(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,name TEXT,salt TEXT,pass BLOB,rev INTEGER DEFAULT 0,data TEXT DEFAULT '[]');
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER,expires INTEGER)`);
const app = express(),
  query = (sql) => db.prepare(sql),
  hash = (s) => createHash("sha256").update(s).digest("hex");
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; worker-src 'self' blob:; frame-ancestors 'none'",
  );
  next();
});
app.use(express.static(__dirname + "/public"));
app.use(
  "/api",
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (
      req.method !== "GET" &&
      (!req.is("application/json") || req.get("x-app") !== "mg")
    )
      return res.sendStatus(403);
    req.token = hash(
      req.headers.cookie?.match(/(?:^|; )mg=([a-f0-9]+)/)?.[1] || "",
    );
    req.user = query(
      "SELECT id,email,name,rev,data FROM users JOIN sessions ON id=uid WHERE token=? AND expires>?",
    ).get(req.token, Date.now());
    next();
  },
  express.json({ limit: "24mb" }),
);
const info = (u) =>
  u
    ? { email: u.email, name: u.name, rev: u.rev, rows: JSON.parse(u.data) }
    : null;
app.get("/api/me", (req, res) => res.json(info(req.user)));
app.post(
  "/api/auth",
  rateLimit({ windowMs: 600000, limit: 30 }),
  async (req, res) => {
    const { email, password, name, signup } = req.body;
    if (
      typeof email !== "string" ||
      !/^\S+@\S+\.\S+$/.test(email) ||
      email.length > 200 ||
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 200
    )
      return res
        .status(400)
        .json("Confira o e-mail e a senha de 8 a 200 caracteres.");
    const get = () => query("SELECT * FROM users WHERE email=?").get(email);
    const existing = get(),
      salt = existing?.salt || randomBytes(16).toString("hex");
    const pass = await require("node:util").promisify(scrypt)(
      password,
      salt,
      64,
    );
    if (signup) {
      if (typeof name !== "string" || !name.trim() || name.length > 50)
        return res.status(400).json("Informe o nome da marmitaria.");
      if (
        !query(
          "INSERT OR IGNORE INTO users(email,name,salt,pass) VALUES(?,?,?,?)",
        ).run(email, name, salt, pass).changes
      )
        return res.status(409).json("E-mail já cadastrado. Faça login.");
    } else if (!existing || !timingSafeEqual(pass, existing.pass))
      return res.status(401).json("E-mail ou senha incorretos.");
    const u = get(),
      token = randomBytes(32).toString("hex"),
      maxAge = 30 * 86400000;
    query("DELETE FROM sessions WHERE expires<? OR token=?").run(
      Date.now(),
      req.token,
    );
    query("INSERT INTO sessions VALUES(?,?,?)").run(
      hash(token),
      u.id,
      Date.now() + maxAge,
    );
    res
      .cookie("mg", token, {
        httpOnly: true,
        sameSite: "strict",
        secure: req.secure || req.headers["x-forwarded-proto"] === "https",
        maxAge,
      })
      .json(info(u));
  },
);
app.post("/api/logout", (req, res) => {
  query("DELETE FROM sessions WHERE token=?").run(req.token);
  res.clearCookie("mg").json(null);
});
app.post("/api/save", (req, res) => {
  const { rows, rev, email } = req.body;
  if (!req.user || email !== req.user.email)
    return res
      .status(401)
      .json("Sessão alterada. Atualize a página e entre novamente.");
  if (
    !Array.isArray(rows) ||
    rows.some(
      (r) =>
        !r ||
        !Number.isSafeInteger(r.amount) ||
        r.amount < 0 ||
        typeof r.date !== "string" ||
        typeof r.id !== "string",
    )
  )
    return res.status(400).json("Dados inválidos.");
  if (
    !query("UPDATE users SET data=?,rev=rev+1 WHERE id=? AND rev=?").run(
      JSON.stringify(rows),
      req.user.id,
      rev,
    ).changes
  )
    return res
      .status(409)
      .json("Houve outra alteração. Atualize a página antes de salvar.");
  res.json(rev + 1);
});
app.use((e, req, res, next) =>
  res
    .status(e.status || 500)
    .json(
      e.status === 413
        ? "Limite de dados atingido. Remova anexos."
        : "Erro ao processar os dados.",
    ),
);
app.listen(process.env.PORT || 4317, process.env.HOST || "127.0.0.1", () =>
  console.log("MarmitaGestor disponível"),
);
