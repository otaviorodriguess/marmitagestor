const express = require("express");
const { randomUUID: uid } = require("node:crypto");
const iso = (d) => d.toLocaleDateString("sv-SE");
const today = () => iso(new Date());
const shift = (day, n) => {
  const d = new Date(day + "T12:00:00");
  d.setDate(d.getDate() + n);
  return iso(d);
};
function demo() {
  const a = [];
  function add(type, amount, n, extra) {
    a.unshift({ id: uid(), date: shift(today(), -n), type, amount, ...extra });
  }
  for (let n = 6; n >= 0; n--) {
    const q = [24, 15, 20, 13, 17, 23, 18][n];
    add("prod", 0, n, { size: "Média", qty: q + 6 });
    add("prod", 0, n, { size: "Grande", qty: 16 });
    add("prod", 0, n, { size: "Pequena", qty: 10 });
    add("in", q * 2200, n, {
      category: "Marmita",
      size: "Média",
      qty: q,
      method: "Pix",
    });
    add("out", 18000 + n * 1000, n, { category: "Carnes", method: "Pix" });
    add("in", 14400, n, {
      category: "Marmita",
      qty: 8,
      size: "Pequena",
      method: "Dinheiro",
    });
    add("in", 10000, n, {
      category: "Marmita",
      qty: 4,
      size: "Grande",
      method: "Fiado",
      client: ["Oficina Silva", "Marina", "João"][n % 3],
      due: shift(today(), 2 - n),
    });
    add("in", 20000, n, {
      category: "Marmita",
      qty: 8,
      size: "Grande",
      method: "Cartão",
    });
    add("out", 6350 + n * 250, n, {
      category: "Embalagens",
      method: "Dinheiro",
    });
    add("in", 5000, n, {
      category: "Marmita",
      qty: 2,
      size: "Grande",
      client: "Ana Lima",
      method: "Pix",
    });
  }
  return a;
}

let account = {
  email: "demo@example.invalid",
  name: "Marmitaria da Ana",
  rows: demo(),
  rev: 0,
  applied: [],
};
express()
  .use(express.json({ limit: "5mb" }))
  .get("/api/me", (_, res) => res.json(account))
  .post("/api/logout", (_, res) =>
    res
      .status(400)
      .json("Esta é uma demonstração local. Feche a aba para sair."),
  )
  .post("/api/save", (req, res) => {
    const { rows, rev, operation } = req.body;
    if (rev !== account.rev) return res.status(409).json("Atualize os dados.");
    account = {
      ...account,
      rows,
      rev: rev + 1,
      applied: [...account.applied, operation].slice(-256),
    };
    res.json(account);
  })
  .use(express.static("public"))
  .listen(4391, "127.0.0.1", () =>
    console.log("Demonstração em http://127.0.0.1:4391"),
  );
