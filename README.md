<div align="center">
  <img src="public/192.png" width="76" alt="">
  <h1>MarmitaGestor</h1>
  <p><strong>Do primeiro pedido ao fechamento do caixa, pelo celular.</strong></p>
  <p>Controle de produção, vendas e fiado para pequenas marmitarias, mesmo quando a internet cai.</p>
  <p>
    <img alt="Node.js 24" src="https://img.shields.io/badge/Node.js-24-125847?style=flat-square">
    <img alt="PWA instalável" src="https://img.shields.io/badge/PWA-instalável-ef713a?style=flat-square">
    <img alt="IndexedDB" src="https://img.shields.io/badge/Offline-IndexedDB-125847?style=flat-square">
    <img alt="Vercel Blob" src="https://img.shields.io/badge/Vercel-Blob-192e2a?style=flat-square">
  </p>
  <p><a href="https://marmitagestor-tavin.vercel.app/"><strong>Acessar o app</strong></a> · <a href="#demo">Rodar a demonstração</a> · <a href="#arquitetura">Conhecer o código</a></p>
</div>

<p align="center">
  <img src="docs/celular.png" width="31%" alt="Visão geral com saldo, entradas e saídas">
  <img src="docs/producao.png" width="31%" alt="Produção e quantidade disponível por tamanho">
  <img src="docs/relatorios.png" width="31%" alt="Resumo financeiro e exportação de relatórios">
</p>

<p align="center"><sub>Telas da demonstração com dados fictícios. A versão online exige convite para criar conta.</sub></p>

## Uma venda, três controles

A cozinha preparou **30 marmitas médias**. Um cliente levou duas por R$ 44 no fiado e depois pagou R$ 20 via Pix. O que mudou?

| Momento | Disponíveis | A receber | Entrou no caixa |
| --- | ---: | ---: | ---: |
| Produção registrada | 30 | R$ 0 | R$ 0 |
| Venda no fiado | 28 | R$ 44 | R$ 0 |
| Pagamento parcial | 28 | R$ 24 | R$ 20 |

A venda baixa a produção no momento da entrega. Cada recebimento reduz a dívida e entra no caixa uma única vez. O saldo do período mostra o que entrou menos o que saiu. Já a calculadora de custo usa o valor do lote e a quantidade produzida para estimar a margem por marmita.

<details>
<summary><strong>Ver o painel no computador</strong></summary>

![Painel com gráfico de fluxo de caixa, produção e movimentações](docs/painel.png)

</details>

## O que dá para fazer

| Área | Recursos |
| --- | --- |
| **Caixa** | Entradas, despesas, comprovantes e filtros por período |
| **Produção** | Lotes por tamanho, vendas, sobras e custo unitário |
| **Fiado** | Vencimentos, baixas parciais e mensagem de cobrança pelo WhatsApp |
| **Relatórios** | Gastos por categoria, formas de pagamento e exportação em PDF e Excel |
| **Celular** | Instalação como PWA, tema escuro e lançamentos offline |

<a id="demo"></a>
## Experimente em três comandos

Com **Node.js 24** e npm instalados, execute no terminal.

```bash
git clone https://github.com/otaviorodriguess/marmitagestor.git
cd marmitagestor
npm ci && npm start
```

Abra [127.0.0.1:4391](http://127.0.0.1:4391). A demonstração usa uma conta fictícia em memória e dispensa login, convite e credenciais da Vercel. O servidor recria os dados ao reiniciar. Use apenas informações de teste.

**Experimento de um minuto** · Abra **Fiado**, registre uma venda e receba parte do valor. Volte ao início e confira o saldo. Em seguida, desligue a conexão, registre uma despesa e reconecte para acompanhar a sincronização.

## Quando a internet cai

Depois do primeiro acesso online, o app guarda uma cópia dos registros no aparelho. O service worker mantém os arquivos da interface disponíveis. O IndexedDB preserva as alterações pendentes mesmo ao recarregar a página.

```mermaid
flowchart LR
  A[Venda no celular] --> B[(IndexedDB)]
  B --> C[Fila local]
  C --> D{Conexão disponível?}
  D -->|Ainda não| C
  D -->|Sim| E{Registro mudou em outro aparelho?}
  E -->|Sim| F[Revisão pelo usuário]
  E -->|Não| G[(Vercel Blob privado)]
  F --> G
```

A sincronização acontece com o app aberto ou ao reabri-lo. O servidor registra identificadores das operações recentes para evitar duplicação em reenvios. Quando dois aparelhos editam o mesmo lançamento, o app pede uma revisão.

> [!IMPORTANT]
> Aguarde o envio das pendências antes de limpar os dados do navegador. Em aparelhos compartilhados, saia da conta após sincronizar. O primeiro login e a consulta a comprovantes armazenados na nuvem exigem conexão.

<a id="arquitetura"></a>
## Por dentro do projeto

| Caminho | Responsabilidade |
| --- | --- |
| [src/online.js](src/online.js) | Navegação, formulários, cálculos e gráficos |
| [src/sync.js](src/sync.js) | IndexedDB, fila de alterações e resolução de conflitos |
| [src/reports.js](src/reports.js) | Arquivos PDF e XLSX |
| [public/sw.js](public/sw.js) | Cache dos recursos da PWA |
| [api/](api/) | Autenticação, sessões e armazenamento privado na Vercel |
| [local/](local/) | Versão independente com Express e SQLite |
| [test/](test/) | Servidor de demonstração e testes de navegador |

### Verificar o modo offline

```bash
npx playwright install chromium
npm test
```

A suíte abre duas sessões isoladas do Chromium e usa um servidor local em memória. Os testes rodam sem acesso à conta de produção.

| Cenário | O que o teste verifica |
| --- | --- |
| [🍱 Produção](test/producao.cjs) | A tentativa de vender 31 marmitas de um lote de 30 mantém o estoque intacto. |
| [💰 Fiado](test/fiado.cjs) | De uma venda de R$ 44, só os R$ 20 pagos entram no caixa. Os R$ 24 restantes continuam em aberto. |
| [📊 Relatórios](test/relatorios.cjs) | Mesmo sem internet, os arquivos têm a extensão e a assinatura esperadas para PDF e XLSX. |
| [🔄 Sincronização](test/offline.cjs) | Dois aparelhos conciliam vendas e resolvem conflitos. O teste também simula resposta perdida e confere os comprovantes, o lote e a baixa no servidor. |

### Rodar com SQLite

Para experimentar contas locais persistentes, execute na raiz do repositório.

```bash
cd local
npm ci
npm run build
npm start
```

Abra [127.0.0.1:4317](http://127.0.0.1:4317). Essa edição mantém seu próprio banco SQLite e não sincroniza com a conta da nuvem.

### Publicação pelo GitHub

A Vercel acompanha a branch **main** deste repositório. A cada push, ela executa `npm run build`, publica a pasta `public` e disponibiliza as funções de `api/`. Quando a implantação termina com sucesso, o [endereço do app](https://marmitagestor-tavin.vercel.app/) passa a servir a nova versão.

Use outras branches para prévias. As credenciais do armazenamento de produção ficam restritas ao ambiente de produção. Para conferir qual revisão está no ar, compare o identificador do commit no GitHub com o da implantação na Vercel.

### Publicar uma instância própria

1. Importe a raiz do repositório na Vercel com o preset **Other**, Node.js 24, build `npm run build` e saída `public`.
2. Conecte um **Vercel Blob privado** e confira a variável `BLOB_READ_WRITE_TOKEN` no ambiente de destino.
3. Defina `MARMITA_INVITE` como segredo de cadastro. Escolha um código aleatório e compartilhe apenas com pessoas autorizadas.
4. Faça o deploy e teste o cadastro, a gravação e a leitura em outro navegador.

A versão atual grava um documento por conta, com limite de 3,5 MB para os registros e fotos em arquivos separados. Para operar com dados reais, planeje backups, recuperação de acesso e limites de uso da hospedagem.

---

<p align="center">Desenvolvido por <a href="https://github.com/otaviorodriguess">@otaviorodriguess</a> · MarmitaGestor 🍱</p>
