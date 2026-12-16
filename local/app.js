import {
  createIcons,
  House,
  Wallet,
  CookingPot,
  BookOpen,
  ChartNoAxesCombined,
  ChevronRight,
  ChevronDown,
  CalendarDays,
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  EyeOff,
  Plus,
  Minus,
  Utensils,
  ShoppingBasket,
  Package,
  Check,
  Settings,
  Sun,
  Moon,
  X,
  Trash2,
  Paperclip,
  Calculator,
  MessageCircle,
  FileDown,
  Store,
  HandCoins,
  LogOut,
  Pencil,
  ArrowRight,
  ChartPie,
  ReceiptText,
} from "lucide";
const icons = {
  House,
  Wallet,
  CookingPot,
  BookOpen,
  ChartNoAxesCombined,
  ChevronRight,
  ChevronDown,
  CalendarDays,
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  EyeOff,
  Plus,
  Minus,
  Utensils,
  ShoppingBasket,
  Package,
  Check,
  Settings,
  Sun,
  Moon,
  X,
  Trash2,
  Paperclip,
  Calculator,
  MessageCircle,
  FileDown,
  Store,
  HandCoins,
  LogOut,
  Pencil,
  ArrowRight,
  ChartPie,
  ReceiptText,
};
const $ = (q) => document.querySelector(q),
  icon = (n) => `<i data-lucide="${n}"></i>`,
  paint = () => createIcons({ icons });
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const iso = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
const date = (d) => new Date(d + "T12:00:00"),
  today = () => iso(new Date()),
  shift = (d, n) => {
    let t = date(d);
    t.setDate(t.getDate() + n);
    return iso(t);
  };
const br = (d) => d.split("-").reverse().join("/"),
  money = (v) =>
    (v / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
  sum = (a, f = (r) => r.amount) => a.reduce((s, r) => s + f(r), 0);
const uid = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
let user = null,
  rows = [],
  page = 0,
  period = 0,
  from = today(),
  to = from,
  hidden = false,
  filter = "Todos",
  busy = false,
  timer;
const dialog = $("dialog"),
  pages = ["Início", "Caixa", "Produção", "Fiado", "Relatórios"],
  navIcons = [
    "house",
    "wallet",
    "cooking-pot",
    "book-open",
    "chart-no-axes-combined",
  ];
const sizes = ["Pequena", "Média", "Grande", "Especial"],
  methods = ["Pix", "Dinheiro", "Cartão", "Fiado"],
  expenses = [
    "Ingredientes",
    "Carnes",
    "Verduras e legumes",
    "Arroz e feijão",
    "Embalagens",
    "Gás",
    "Água e energia",
    "Funcionários",
    "Entrega",
    "Aluguel",
    "Outros",
  ];
const btn = (action, label, cls = "", arg = "") =>
  `<button type="button" class="${cls}" data-a="${action}" data-id="${esc(arg)}">${label}</button>`;
const ib = (action, ico, title, arg = "") =>
  `<button type="button" aria-label="${title}" data-a="${action}" data-id="${esc(arg)}">${icon(ico)}</button>`;
const tag = (ico, cls = "") => `<span class="tag ${cls}">${icon(ico)}</span>`;
const line = (a, b, cls = "") => `<div class="line ${cls}">${a}${b}</div>`;
const head = (a, b = "") => line(`<h2>${a}</h2>`, b, "head");
const card = (s) => `<section>${s}</section>`,
  empty = (s) => `<p class="empty">${s}</p>`;
const amt = (v) => (hidden ? "••••" : money(v));
function toast(s) {
  clearTimeout(timer);
  $("#toast").textContent = s;
  timer = setTimeout(() => ($("#toast").textContent = ""), 3300);
}
async function api(path, data) {
  const r = await fetch(
    "/api/" + path,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-app": "mg" },
          body: JSON.stringify(data),
        }
      : {},
  );
  const result = await r.json().catch(() => null);
  if (!r.ok)
    throw Error(
      result ||
        "Falha na conexão ou muitas tentativas. Tente novamente mais tarde.",
    );
  return result;
}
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
function setUser(u) {
  user = u;
  rows = u?.rows ?? JSON.parse(localStorage.demoRows || "null") ?? demo();
  if (!u && !localStorage.demoRows)
    localStorage.demoRows = JSON.stringify(rows);
  page = period = 0;
  filter = "Todos";
  hidden = false;
  render();
}
function balance(r, a = rows) {
  return r.amount - sum(a.filter((p) => p.parent === r.id));
}
const debts = (a) => a.filter((r) => r.method === "Fiado" && balance(r) > 0);
function stock(a, s) {
  return sum(
    a.filter((r) => r.size === s),
    (r) => (r.type === "prod" ? r.qty : -r.qty),
  );
}
async function save(next) {
  const inventory = new Map();
  for (const r of next) {
    if (r.size) {
      const key = r.date + r.size;
      inventory.set(
        key,
        (inventory.get(key) || 0) + (r.type === "prod" ? r.qty : -r.qty),
      );
    }
    if (r.method === "Fiado" && balance(r, next) < 0)
      throw Error("O total já recebido supera o valor informado.");
  }
  if ([...inventory.values()].some((n) => n < 0))
    throw Error(
      "Produção insuficiente para essa data e tamanho. Confira a aba Produção.",
    );
  if (user)
    user.rev = await api("save", {
      rows: next,
      email: user.email,
      rev: user.rev,
    });
  else localStorage.demoRows = JSON.stringify(next);
  rows = next;
  render();
}
function range() {
  const d = today(),
    week = shift(d, -((date(d).getDay() + 6) % 7));
  return [
    [d, d],
    [week, shift(week, 6)],
    [
      d.slice(0, 8) + "01",
      iso(new Date(date(d).getFullYear(), date(d).getMonth() + 1, 0)),
    ],
    [from, to],
  ][period];
}
function stats(a) {
  const incoming = sum(
      a.filter((r) => r.type === "in" && r.method !== "Fiado"),
    ),
    out = sum(a.filter((r) => r.type === "out")),
    made = sum(
      a.filter((r) => r.type === "prod"),
      (r) => r.qty,
    ),
    sold = sum(
      a.filter((r) => r.type === "in" && r.size),
      (r) => r.qty,
    );
  return {
    incoming,
    out,
    made,
    sold,
    net: incoming - out,
    pending: sum(debts(a), (r) => balance(r)),
  };
}
const selected = () => {
  const [start, end] = range();
  return rows
    .filter((r) => r.date >= start && r.date <= end)
    .sort((a, b) => b.date.localeCompare(a.date));
};
const periods = ["Hoje", "Semana", "Mês", "Período"];
function filters() {
  return `<div class="filters">${periods.map((p, i) => btn("period", (i === 3 ? icon("calendar-days") : "") + p, period === i ? "active" : "", i)).join("")}</div>`;
}
function hero(a) {
  const { incoming, out, net } = stats(a);
  return `<div class="hero ${Math.abs(net) > 9999999 ? "large" : ""}"><div class="money">Saldo ${["do dia", "da semana", "do mês", "do período"][period]}${ib("hide", hidden ? "eye-off" : "eye", "Mostrar ou ocultar valores")}</div><strong>${amt(net)}</strong><div class="totals">${["Entradas", "Saídas"].map((t, i) => `<div>${tag(i ? "arrow-up-right" : "arrow-down-left", i ? "red" : "green")}<span>${t}<b>${amt(i ? out : incoming)}</b></span></div>`).join("")}</div></div><div class="actions">${btn("in", icon("plus") + "Nova entrada", "primary")}${btn("out", icon("minus") + "Nova saída", "negative")}</div>`;
}
function production(a, full = false) {
  const { made, sold } = stats(a),
    pct = made ? Math.round((sold * 100) / made) : 0;
  return card(
    head(
      "Produção" + (period === 0 ? " de hoje" : ""),
      full
        ? ib("prod", "plus", "Registrar produção")
        : btn("go", "Ver detalhes " + icon("chevron-right"), "link", 2),
    ) +
      `<div class="summary"><div class="ring" style="--pct:${pct}%"><b>${pct}%<small>vendidas</small></b></div><div>${["Produzidas", "Vendidas", "Restantes"].map((t, i) => line(`<span><i class="dot d${i}"></i>${t}</span>`, `<b>${[made, sold, made - sold][i]}</b>`)).join("")}</div></div>` +
      (!made ? btn("prod", "Registrar produção", "link") : "") +
      (full
        ? sizes
            .map((s) => {
              const v = stats(a.filter((r) => r.size === s));
              return line(
                `<b>${s}</b>`,
                `<span>${v.sold} de ${v.made} vendidas</span>`,
                "item",
              );
            })
            .join("")
        : ""),
  );
}
function chart() {
  const days = Array.from({ length: 7 }, (_, i) =>
    shift(period === 3 ? to : today(), i - 6),
  );
  const data = days.map((d) => stats(rows.filter((r) => r.date === d))),
    max = Math.max(1, ...data.flatMap((r) => [r.incoming, r.out]));
  return card(
    head("Fluxo de caixa", "<small>Últimos 7 dias</small>") +
      `<div class="legend"><i class="dot d1"></i>Entradas <i class="dot d3"></i>Saídas</div><div class="bars">${data.map(({ incoming, out }, i) => btn("day", `<span><i style="height:${(incoming / max) * 100}%"></i><i style="height:${(out / max) * 100}%"></i></span><small>${date(days[i]).toLocaleString("pt-BR", { weekday: "short" }).slice(0, 3)}</small>`, "", days[i])).join("")}</div>`,
  );
}
function title(r) {
  return r.type === "prod"
    ? "Produção · " + r.size
    : r.size
      ? `${r.qty}× Marmita ${r.size}`
      : r.category;
}
function entry(r) {
  const neg = r.type === "out",
    credit = r.method === "Fiado",
    prod = r.type === "prod";
  return btn(
    "detail",
    tag(
      prod
        ? "cooking-pot"
        : neg
          ? "shopping-basket"
          : credit
            ? "book-open"
            : "utensils",
      neg ? "red" : credit ? "orange" : "green",
    ) +
      `<span class="desc"><b>${esc(title(r))}</b><small>${esc([r.client, r.method, br(r.date).slice(0, 5)].filter(Boolean).join(" · "))}</small></span><b class="${neg ? "loss" : credit ? "due" : "gain"}">${prod ? r.qty + " un." : (neg ? "− " : credit ? "" : "+ ") + amt(r.amount)}</b>`,
    "item",
    r.id,
  );
}
function list(a, t, more = false) {
  return card(
    head(
      t,
      more ? btn("go", "Ver todas " + icon("chevron-right"), "link", 1) : "",
    ) + (a.map(entry).join("") || empty("Nenhum registro neste período.")),
  );
}
function reports(a) {
  const s = stats(a);
  const group = (name, type, key, total) =>
    card(
      head(name) +
        ([
          ...new Set(
            a
              .filter((r) => r.type === type && r.method !== "Fiado")
              .map((r) => r[key]),
          ),
        ]
          .map((k) => {
            const v = sum(
              a.filter(
                (r) => r.type === type && r[key] === k && r.method !== "Fiado",
              ),
            );
            return (
              line(esc(k), `<b>${amt(v)}</b>`, "item") +
              `<progress value="${v}" max="${total}"></progress>`
            );
          })
          .join("") || empty("Sem lançamentos.")),
    );
  return (
    card(
      head("Resumo financeiro") +
        [
          "Entradas recebidas",
          "Saídas",
          "Saldo de caixa",
          "Fiado do período em aberto",
        ]
          .map((t, i) =>
            line(
              t,
              `<b>${amt([s.incoming, s.out, s.net, s.pending][i])}</b>`,
              "item",
            ),
          )
          .join("") +
        '<p>Saldo de caixa é a diferença entre recebimentos e pagamentos. Não representa necessariamente o lucro.</p><div class="actions">' +
        btn("pdf", icon("file-down") + "PDF", "soft") +
        btn("excel", icon("file-down") + "Excel", "soft") +
        "</div>",
    ) +
    `<div class="grid">${group("Entradas por pagamento", "in", "method", s.incoming)}${group("Gastos por categoria", "out", "category", s.out)}</div>` +
    production(a, true) +
    btn(
      "calc",
      icon("calculator") + "Calcular custo por marmita",
      "primary wide",
    )
  );
}
function fiado() {
  const open = debts(rows).sort((a, b) => a.due.localeCompare(b.due));
  return (
    card(
      head("Total a receber", btn("credit", "+ Novo fiado", "link")) +
        `<h1>${amt(sum(open, (r) => balance(r)))}</h1><p>Todos os períodos · ${open.length} em aberto</p>` +
        (open
          .map(
            (r) =>
              `<div class="debt">${line(`<b>${esc(r.client)}</b>`, `<b>${amt(balance(r))}</b>`)}<small class="${r.due < today() ? "loss" : ""}">${r.due < today() ? "Venceu" : "Vence"} em ${br(r.due)} · ${esc(title(r))}</small>${line(btn("detail", "Detalhes", "link", r.id), btn("whats", icon("message-circle") + "Cobrar", "soft", r.id) + btn("pay", "Receber", "primary", r.id))}</div>`,
          )
          .join("") || empty("Nenhum fiado em aberto.")),
    ) +
    list(
      rows.filter((r) => r.parent || r.method === "Fiado"),
      "Histórico de fiado",
    )
  );
}
function render() {
  const a = selected(),
    moves = a.filter((r) => r.type !== "prod"),
    name = esc(user?.name || "Marmitaria da Ana");
  const nav = pages
    .map((p, i) =>
      btn("go", icon(navIcons[i]) + p, page === i ? "current" : "", i),
    )
    .join("");
  const logo =
    '<div class="logo"><img src="/logo.svg" alt="">Marmita<span>Gestor</span></div>';
  const [start, end] = range();
  const label =
    period === 0
      ? date(start).toLocaleDateString("pt-BR", {
          weekday: "long",
          day: "numeric",
          month: "long",
        })
      : br(start) + " a " + br(end);
  let content = "";
  if (page === 0)
    content =
      hero(a) +
      `<div class="grid">${production(a)}${chart()}</div>` +
      list(moves.slice(0, 5), "Últimas movimentações", true);
  if (page === 1)
    content =
      hero(a) +
      `<div class="chips">${["Todos", "Entradas", "Saídas", "Fiado"].map((t) => btn("filter", t, t === filter ? "soft" : "", t)).join("")}</div>` +
      list(
        moves.filter(
          (r) =>
            filter === "Todos" ||
            (filter === "Fiado"
              ? r.method === "Fiado"
              : r.method !== "Fiado" &&
                r.type === (filter === "Entradas" ? "in" : "out")),
        ),
        "Movimentações",
      );
  if (page === 2)
    content =
      btn("prod", icon("plus") + "Registrar produção", "primary wide") +
      production(a, true) +
      btn(
        "calc",
        icon("calculator") + "Calcular custo por marmita",
        "soft wide",
      ) +
      list(
        a.filter((r) => r.type === "prod"),
        "Lotes de produção",
      );
  if (page === 3) content = fiado();
  if (page === 4) content = reports(a);
  $("#root").innerHTML =
    `<aside>${logo}<nav>${nav}</nav>${btn("settings", icon("settings") + "Configurações", "config")}</aside><main><header>${logo}<div class="store">${icon("store")}${name}</div>${user ? "" : btn("settings", "Demonstração", "badge")}${btn("settings", esc((user?.name || "Ana").slice(0, 1).toUpperCase()), "avatar")}</header><div class="top"><div><h1>${page ? pages[page] : "Visão geral"}</h1>${page === 3 ? "" : `<small class="date">${label}</small>`}</div>${page === 3 ? "" : filters()}</div>${content}</main>`;
  paint();
}
function field(label, key, type = "text", value = "", attrs = "") {
  return `<label>${label}<input type="${type}" name="${key}" value="${esc(value)}" ${attrs} ${type === "text" ? 'maxlength="80"' : ""}></label>`;
}
const select = (label, key, options, v) =>
  `<label>${label}<select name="${key}">${options.map((t) => `<option ${v === t ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;
const cash = (label = "Valor (R$)", v) =>
  field(
    label,
    "amount",
    "text",
    v ? (v / 100).toFixed(2).replace(".", ",") : "",
    'inputmode="decimal" placeholder="0,00" required',
  );
const quantity = (v) =>
  field("Quantidade", "qty", "number", v, 'min="1" max="99999" required');
const cents = (v) => {
  if (!/^\d{1,8}([,.]\d{1,2})?$/.test(v.trim()) || !Number(v.replace(",", ".")))
    throw Error("Informe um valor positivo, como 24,90.");
  return Math.round(Number(v.replace(",", ".")) * 100);
};
function modal(title, body, label, submit) {
  dialog.innerHTML = `${head(title, ib("close", "x", "Fechar"))}<form>${body}<div class="error" role="alert"></div>${label ? `<button class="primary wide">${label}</button>` : ""}</form>`;
  paint();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.onsubmit = async (e) => {
    e.preventDefault();
    if (busy || !submit) return;
    busy = true;
    const f = e.target,
      values = Object.fromEntries(new FormData(f));
    f.inert = true;
    try {
      await submit(values);
      dialog.close();
      toast("Tudo certo!");
    } catch (err) {
      $(".error").textContent = err.message;
      $(".error").scrollIntoView({ block: "nearest" });
    } finally {
      busy = false;
      f.inert = false;
    }
  };
}
async function photo(file) {
  const img = await createImageBitmap(file),
    c = document.createElement("canvas"),
    scale = Math.min(1, 900 / Math.max(img.width, img.height));
  c.width = img.width * scale;
  c.height = img.height * scale;
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return c.toDataURL("image/jpeg", 0.72);
}
function edit(type, r = {}, parent) {
  const prod = type === "prod",
    neg = type === "out",
    pay = !!parent,
    credit = type === "credit" || r.method === "Fiado";
  const categories = neg
    ? expenses
    : ["Marmita", "Bebida", "Encomenda", "Outra receita"];
  const base = field(
    "Data",
    "date",
    "date",
    r.date || today(),
    `required max="${today()}" ${pay ? 'min="' + parent.date + '"' : ""}`,
  );
  modal(
    r.id
      ? "Editar registro"
      : prod
        ? "Registrar produção"
        : pay
          ? "Receber de " + esc(parent.client)
          : neg
            ? "Nova saída"
            : credit
              ? "Novo fiado"
              : "Nova entrada",
    (pay
      ? `<p>Em aberto · ${money(balance(parent))}</p>`
      : prod
        ? ""
        : select("Categoria", "category", categories, r.category)) +
      (neg || pay
        ? ""
        : `<div class="pair" id="meal">${select(
            "Tamanho",
            "size",
            sizes,
            r.size ||
              (!prod &&
                sizes.find(
                  (s) =>
                    stock(
                      rows.filter((p) => p.date === today()),
                      s,
                    ) > 0,
                )),
          )}${quantity(r.qty || 1)}</div><small id="available"></small>`) +
      (prod
        ? ""
        : cash("Valor total (R$)", pay ? balance(parent) : r.amount) +
          select(
            "Pagamento",
            "method",
            neg || pay ? methods.slice(0, 3) : methods,
            credit ? "Fiado" : r.method,
          )) +
      base +
      (!neg && !prod && !pay
        ? field("Cliente", "client", "text", r.client) +
          `<div id="credit">${field("Vencimento", "due", "date", r.due || shift(today(), 7), "required")}</div>`
        : "") +
      field("Observação opcional", "note", "text", r.note) +
      (neg
        ? field(
            "Foto do comprovante",
            "photo",
            "file",
            "",
            'accept="image/*"',
          ) +
          (r.photo
            ? '<label><input type="checkbox" name="remove"> Remover foto atual</label>'
            : "")
        : ""),
    pay ? "Confirmar recebimento" : "Salvar",
    async (v) => {
      const item = {
        id: r.id || uid(),
        type: prod ? "prod" : neg ? "out" : "in",
        date: v.date,
        note: v.note.trim(),
        amount: prod ? 0 : cents(v.amount),
      };
      if (!prod)
        Object.assign(item, {
          method: v.method,
          category: pay ? "Recebimento de fiado" : v.category,
        });
      if (prod || v.category === "Marmita")
        Object.assign(item, { size: v.size, qty: +v.qty });
      if (pay)
        Object.assign(item, { client: parent.client, parent: parent.id });
      else if (v.client) item.client = v.client.trim();
      if (v.method === "Fiado") {
        if (!item.client || v.due < v.date)
          throw Error(
            "Informe cliente e vencimento igual ou posterior à venda.",
          );
        item.due = v.due;
      }
      const payments = rows.filter((p) => p.parent === r.id && r.id);
      if (
        payments.length &&
        (v.method !== "Fiado" ||
          payments.some((p) => p.date < v.date) ||
          item.client !== r.client)
      )
        throw Error(
          "Há recebimentos vinculados. Confira o cliente, a data e a forma de pagamento.",
        );
      if (neg)
        item.photo = v.photo.size
          ? await photo(v.photo)
          : v.remove
            ? null
            : r.photo;
      await save(
        r.id ? rows.map((p) => (p.id === r.id ? item : p)) : [item, ...rows],
      );
    },
  );
  const f = $("form");
  function update() {
    if (!$("#meal") || prod) return;
    const show = f.elements.category.value === "Marmita",
      fiado = f.elements.method.value === "Fiado";
    $("#meal").hidden = !show;
    const left = stock(
      rows.filter((p) => p.date === f.elements.date.value && p.id !== r.id),
      f.elements.size.value,
    );
    $("#available").textContent = show
      ? left
        ? left + " disponíveis nesta data"
        : "Registre a produção deste tamanho antes de vender."
      : "";
    f.elements.qty.disabled = !show;
    $("#credit").hidden = !fiado;
    f.elements.due.disabled = !fiado;
    f.elements.client.required = fiado;
  }
  f.onchange = update;
  update();
}
function detail(r) {
  modal(
    "Detalhes",
    `<h2>${esc(title(r))}</h2><h1>${r.type === "prod" ? r.qty + " un." : money(r.amount)}</h1><p>${esc([br(r.date), r.method, r.client, r.note].filter(Boolean).join(" · "))}</p>` +
      (r.photo?.startsWith("data:image/jpeg;base64,")
        ? `<img class="photo" alt="Comprovante" src="${esc(r.photo)}">`
        : "") +
      (r.method === "Fiado"
        ? `<p>Em aberto · ${money(balance(r))} · Vencimento ${br(r.due)}</p>` +
          rows
            .filter((p) => p.parent === r.id)
            .map(entry)
            .join("")
        : "") +
      (r.parent
        ? ""
        : btn("edit", icon("pencil") + "Editar", "soft wide", r.id)) +
      btn("delete", icon("trash-2") + "Excluir registro", "loss wide", r.id),
  );
}
function calc() {
  modal(
    "Custo por marmita",
    cash("Custo do lote (R$)") +
      quantity(1) +
      field(
        "Preço unitário de venda (R$)",
        "price",
        "text",
        "",
        'inputmode="decimal"',
      ) +
      '<section id="result">Preencha os valores acima.</section>',
  );
  $("form").oninput = () => {
    try {
      const v = Object.fromEntries(new FormData($("form"))),
        cost = cents(v.amount) / Number(v.qty),
        price = cents(v.price);
      if (!(v.qty > 0 && Number.isInteger(+v.qty)))
        throw Error("Quantidade inválida.");
      $("#result").innerHTML =
        line("Custo unitário", money(cost)) +
        line("Margem por unidade", money(price - cost)) +
        line("Margem bruta", (((price - cost) / price) * 100).toFixed(1) + "%");
    } catch {
      $("#result").textContent = "Informe custo, quantidade e preço positivos.";
    }
  };
}
function settings() {
  modal(
    "Minha marmitaria",
    `<h2>${esc(user?.name || "Demonstração")}</h2><p>${esc(user?.email || "Os exemplos e alterações ficam neste navegador. Crie uma conta para começar com o caixa zerado.")}</p>` +
      (user
        ? btn("logout", icon("log-out") + "Sair da conta", "soft wide")
        : btn("signup", "Criar conta", "primary wide") +
          btn("login", "Já tenho conta", "soft wide")) +
      btn(
        "theme",
        icon(document.body.className ? "sun" : "moon") +
          (document.body.className ? "Tema claro" : "Tema escuro"),
        "wide",
      ) +
      (user ? "" : btn("reset", "Restaurar exemplos", "link wide")),
  );
}
async function report(type) {
  const a = selected(),
    s = stats(a);
  const data = [
    [user?.name || "Demonstração", ...range().map(br)],
    [
      "Entradas",
      "Saídas",
      "Saldo",
      "A receber*",
      "Produzidas",
      "Vendidas",
      "Restantes",
    ],
    [
      s.incoming / 100,
      s.out / 100,
      s.net / 100,
      s.pending / 100,
      s.made,
      s.sold,
      s.made - s.sold,
    ],
    ["* Vendas do período ainda em aberto"],
    [
      "Data",
      "Descrição",
      "Cliente",
      "Pagamento",
      "Caixa (R$)",
      "Fiado (R$)",
      "Quantidade",
      "Observação",
    ],
    ...a.map((r) => [
      br(r.date),
      title(r),
      r.client || "",
      r.method || "",
      r.method === "Fiado" ? 0 : (r.amount / 100) * (r.type === "out" ? -1 : 1),
      r.method === "Fiado" ? r.amount / 100 : 0,
      r.qty || "",
      r.note || "",
    ]),
  ];
  await (
    await import("/reports.js")
  ).download(type, data, "MarmitaGestor-" + range().join("-"));
}
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-a]");
  if (!el || busy) return;
  const { a, id } = el.dataset,
    r = rows.find((p) => p.id === id);
  try {
    switch (a) {
      case "close":
        dialog.close();
        return;
      case "go":
        page = +id;
        filter = "Todos";
        window.scrollTo(0, 0);
        break;
      case "period":
        if (+id !== 3) {
          period = +id;
          break;
        }
        return modal(
          "Escolher período",
          field("De", "from", "date", from, "required") +
            field("Até", "to", "date", to, "required"),
          "Aplicar",
          (v) => {
            if (v.from > v.to) throw Error("Confira a ordem das datas.");
            from = v.from;
            to = v.to;
            period = 3;
            render();
          },
        );
      case "day":
        period = 3;
        from = to = id;
        page = 1;
        filter = "Todos";
        window.scrollTo(0, 0);
        break;
      case "filter":
        filter = id;
        break;
      case "hide":
        hidden = !hidden;
        break;
      case "prod":
      case "in":
      case "out":
      case "credit":
        return edit(a);
      case "detail":
        return detail(r);
      case "pay":
        return edit("in", {}, r);
      case "edit":
        return edit(r.type, r);
      case "delete":
        return modal(
          "Excluir registro?",
          `<p>${esc(title(r))} · ${br(r.date)}. Esta ação não pode ser desfeita.</p>`,
          "Confirmar exclusão",
          async () => {
            if (rows.some((p) => p.parent === id))
              throw Error("Exclua os recebimentos vinculados primeiro.");
            await save(rows.filter((p) => p.id !== id));
          },
        );
      case "whats":
        window.open(
          "https://wa.me/?text=" +
            encodeURIComponent(
              `Olá, ${r.client}! O saldo em aberto da compra de ${br(r.date)} é de ${money(balance(r))}, com vencimento em ${br(r.due)}. Podemos combinar o pagamento?`,
            ),
          "_blank",
          "noopener",
        );
        return;
      case "pdf":
      case "excel":
        await report(a);
        return;
      case "calc":
        return calc();
      case "settings":
        return settings();
      case "theme":
        document.body.classList.toggle("dark");
        localStorage.theme = document.body.className;
        return settings();
      case "reset":
        return modal(
          "Restaurar exemplos?",
          "As alterações feitas na demonstração serão perdidas.",
          "Restaurar",
          () => {
            localStorage.removeItem("demoRows");
            setUser(null);
          },
        );
      case "logout":
        await api("logout", {});
        dialog.close();
        return setUser(null);
      case "signup":
      case "login": {
        const signup = a === "signup";
        return modal(
          signup ? "Criar conta" : "Entrar",
          (signup
            ? field("Nome da marmitaria", "name", "text", "", "required")
            : "") +
            field(
              "E-mail",
              "email",
              "email",
              "",
              'required autocomplete="username"',
            ) +
            field(
              "Senha (mínimo de 8 caracteres)",
              "password",
              "password",
              "",
              'required minlength="8" autocomplete="' +
                (signup ? "new" : "current") +
                '-password"',
            ),
          signup ? "Criar conta" : "Entrar",
          async (v) =>
            setUser(
              await api("auth", {
                ...v,
                email: v.email.toLowerCase().trim(),
                signup,
              }),
            ),
        );
      }
      case "retry":
        return init();
        if ("serviceWorker" in navigator)
          navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    render();
  } catch (err) {
    toast(err.message);
  }
});
dialog.oncancel = (e) => {
  if (busy) e.preventDefault();
};
document.body.className = localStorage.theme || "";
async function init() {
  try {
    setUser(await api("me"));
  } catch (err) {
    $("#root").innerHTML =
      "Não foi possível abrir o painel. " +
      esc(err.message) +
      btn("retry", "Tentar novamente", "primary");
  }
}
init();

if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
