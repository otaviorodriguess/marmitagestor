const assert = require("node:assert/strict");
const fs = require("node:fs/promises");

module.exports = async function testarRelatorios({ p, click }) {
  await p.click('nav [data-id="4"]');
  for (const [botao, extensao, assinatura] of [
    ["pdf", ".pdf", "%PDF-"],
    ["excel", ".xlsx", "PK"],
  ]) {
    const [arquivo] = await Promise.all([
      p.waitForEvent("download"),
      click(p, botao),
    ]);
    assert(arquivo.suggestedFilename().endsWith(extensao));
    const conteudo = await fs.readFile(await arquivo.path());
    assert.equal(
      conteudo.subarray(0, assinatura.length).toString(),
      assinatura,
    );
    await arquivo.delete();
  }
  await p.click('nav [data-id="0"]');
  console.log("Relatórios • PDF e Excel gerados sem internet");
};
