const assert = require("node:assert/strict");

module.exports = async function testarProducao({ p, click, fill, submit }) {
  await p.click('nav [data-id="2"]');
  await click(p, "prod");
  await fill(p, "qty", "30");
  await submit(p);

  await p.click('nav [data-id="0"]');
  await click(p, "in");
  await fill(p, "qty", "31");
  await fill(p, "amount", "682");
  await p.click("form button:not([type])");
  await p.waitForSelector("dialog .error:not(:empty)");
  assert.match(await p.innerText("dialog .error"), /Produção insuficiente/);
  await click(p, "close");
  assert.deepEqual(await p.locator(".summary .line b").allTextContents(), [
    "30",
    "0",
    "30",
  ]);
  console.log("Produção • venda acima do estoque recusada sem alterar o lote");
};
