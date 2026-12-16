const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  crypto = require("node:crypto");
const url = "http://127.0.0.1:4390/";
const email = crypto.randomUUID() + "@example.invalid";
let data = { email, name: "Teste offline", rows: [], applied: [], rev: 0 },
  drop = false;
const express = require("express");
const server = express()
  .use(express.json({ limit: "5mb" }))
  .get("/api/me", (req, res) => res.json(data))
  .post("/api/save", (req, res) => {
    const v = req.body;
    if (v.rev !== data.rev) return res.status(409).json("Outra edição");
    data = {
      ...data,
      rows: v.rows,
      rev: data.rev + 1,
      applied: [...data.applied, v.operation],
    };
    if (drop) {
      drop = false;
      return res.destroy();
    }
    res.json(data);
  })
  .use(express.static("./public"))
  .listen(4390, "127.0.0.1");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  const click = (p, a) =>
    p
      .locator('[data-a="' + a + '"]:visible')
      .first()
      .click();
  const fill = (p, k, v) => p.locator('[name="' + k + '"]').fill(v);
  async function submit(p) {
    await p.click("form button:not([type])");
    await p.waitForSelector("dialog", { state: "hidden" });
  }
  async function open() {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    p.setDefaultTimeout(18000);
    p.on("response", async (r) => {
      if (r.url().includes("/api/"))
        console.log(
          r.status(),
          r.url().split("?")[0],
          r.status() >= 400 ? (await r.text()).slice(0, 100) : "",
        );
    });
    p.on("pageerror", (e) => console.log("ERR", e.message));
    await p.goto(url);
    await p.waitForSelector(".hero");
    await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    return p;
  }
  const offline = (p, value) => p.context().setOffline(value);
  const done = (p) =>
    p
      .waitForFunction(
        () =>
          document.querySelector(".hero") &&
          !document.querySelector("#network").textContent,
        null,
        { timeout: 40000 },
      )
      .catch(async (e) => {
        console.log(await p.innerText("#network"));
        throw e;
      });
  const read = (p) =>
    p.evaluate(async () => (await (await fetch("/api/me")).json()).rows);
  async function sale(p, n, edit = false) {
    if (edit) {
      await click(p, "detail");
      await click(p, "edit");
    } else {
      await click(p, "in");
      await p.selectOption("[name=category]", "Bebida");
    }
    await fill(p, "amount", n);
    await submit(p);
  }
  try {
    const a = await open(),
      b = await open();
    await offline(a, true);
    await sale(a, "15");
    await a.reload();
    await a.waitForSelector(".hero");
    assert.match(await a.innerText(".hero"), /15,00/);
    await sale(b, "10");
    await done(b);
    await offline(a, false);
    await done(a);
    assert.equal((await read(a)).length, 2);
    assert.match(await a.innerText(".hero"), /25,00/);
    console.log("offline reload + two device merge PASS");
    await b.reload();
    await b.waitForSelector(".hero");
    await offline(a, true);
    await sale(a, "21", true);
    await sale(b, "23", true);
    await done(b);
    await offline(a, false);
    await a.waitForSelector('#network:has-text("Conflito")');
    await click(a, "sync");
    await click(a, "preferLocal");
    await done(a);
    assert.equal((await read(a))[0].amount, 2100);
    console.log("conflict resolution PASS");
    {
      drop = true;
      await sale(a, "5");
      await done(a);
      assert.equal(data.rows.length, 3);
      console.log("lost response PASS");
    }
    await offline(a, true);
    await click(a, "go");
    await click(a, "out");
    await fill(a, "amount", "2");
    await a.setInputFiles("input[type=file]", "public/192.png");
    await submit(a);
    await click(a, "out");
    await fill(a, "amount", "3");
    await a.setInputFiles("input[type=file]", "public/192.png");
    await submit(a);
    await offline(a, false);
    await done(a);
    assert.equal((await read(a)).filter((r) => r.photo).length, 2);
    console.log("queued receipts PASS");
    await offline(a, true);
    const contexto = { p: a, click, fill, submit };
    await require("./producao.cjs")(contexto);
    await require("./fiado.cjs")(contexto);
    await require("./relatorios.cjs")(contexto);
    await offline(a, false);
    await done(a);

    const registros = await read(a);
    const vendas = registros.filter((r) => r.method === "Fiado");
    assert.equal(vendas.length, 1);
    const [venda] = vendas;
    assert.equal(venda.amount, 4400);
    const baixas = registros.filter((r) => r.parent === venda.id);
    assert.deepEqual(baixas.map((r) => r.amount), [2000]);
    assert.equal(registros.find((r) => r.type === "prod").qty, 30);
    console.log("Sincronização • lote, venda e baixa conferidos no servidor");
  } finally {
    await browser.close();
    if (server) server.close();
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 500));
  process.exitCode = 1;
});
