const assert = require("node:assert/strict");

module.exports = async function testarFiado({ p, click, fill, submit }) {
  const saldo = async () =>
    (await p.innerText(".hero strong")).replace(/\s/g, "");
  const inicial = await saldo();
  await p.click('nav [data-id="3"]');
  await click(p, "credit");
  await fill(p, "client", "Cliente de teste");
  await fill(p, "qty", "2");
  await fill(p, "amount", "44");
  await submit(p);
  await p.click('nav [data-id="0"]');
  assert.equal(await saldo(), inicial);
  assert.deepEqual(await p.locator(".summary .line b").allTextContents(), [
    "30",
    "2",
    "28",
  ]);

  await p.click('nav [data-id="3"]');
  await click(p, "pay");
  await fill(p, "amount", "20");
  await submit(p);
  assert.match(await p.innerText(".debt"), /24,00/);
  await p.reload();
  await p.waitForSelector(".hero");
  const inicialCentavos = Number(inicial.replace(/\D/g, ""));
  assert.equal(
    Number((await saldo()).replace(/\D/g, "")),
    inicialCentavos + 2000,
  );
  console.log("Fiado • só o pagamento parcial entrou no caixa");
};
