const sharp = require("sharp");
const fs = require("fs");
const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="18" fill="#ff783c"/><path d="M10 34H54M13 40H51L45 50H19ZM15 28Q18 16 32 16Q46 16 49 28M32 13V16" fill="white" stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="4"/></svg>`;
fs.writeFileSync("public/logo.svg", logo);
for (const width of [192, 512])
  sharp(Buffer.from(logo), { density: 900 })
    .resize(width)
    .png()
    .toFile("public/" + width + ".png");
let seed = 19;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const circle = (x, y, r, c) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const food = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 238">
<defs><linearGradient id="box" x2="0" y2="1"><stop stop-color="#fff5cf"/><stop offset="1" stop-color="#dca572"/></linearGradient><linearGradient id="meat" x2=".5" y2="1"><stop stop-color="#ffbf51"/><stop offset="1" stop-color="#d8591e"/></linearGradient></defs>
<g transform="translate(178 124) rotate(-12) skewX(8)">
<rect x="-126" y="-64" width="255" height="162" rx="43" fill="#002f29" opacity=".4"/>
<rect x="-128" y="-74" width="256" height="161" rx="39" fill="url(#box)"/>
<rect x="-131" y="-85" width="262" height="153" rx="38" fill="#fff4d7"/>
<rect x="-123" y="-78" width="246" height="138" rx="32" fill="#b67942"/>
<rect x="-118" y="-72" width="236" height="129" rx="29" fill="#884327"/>
${many(44, (i) => circle(-105 + rand() * 203, -47 + rand() * 79, 13 + rand() * 9, ["#468e40", "#8dbb37", "#bdda55"][i % 3]))}
<ellipse cx="-52" cy="-21" rx="62" ry="51" fill="#ffe6b5"/>
${many(370, (i) => {
  let a = rand() * 6.28,
    r = Math.sqrt(rand()),
    x = -52 + Math.cos(a) * 60 * r,
    y = -24 + Math.sin(a) * 50 * r;
  return `<ellipse rx="5" ry="2.5" transform="translate(${x} ${y}) rotate(${rand() * 175})" fill="${["#fffef2", "#fff6d9", "#f9d8a4"][i % 3]}"/>`;
})}
${many(5, (i) => `<g transform="translate(${16 + i * 17} ${-18 - Math.sin(i * 0.8) * 10}) rotate(-24)"><rect width="22" height="69" rx="10" fill="#9f401e"/><rect y="-6" width="21" height="67" rx="10" fill="url(#meat)"/><path d="M1 11l13 -4M4 24l16 -5M2 37l12 -4M7 49l10 -3" stroke="#993d16" stroke-width="3" stroke-linecap="round"/></g>`)}
${many(3, (i) => `<g transform="translate(${19 + i * 32} -55)">${circle(0, 0, 17, "#b9431e")}${circle(0, -4, 16, "#ff6035")}${circle(-5, -10, 4, "#ffaf6d")}</g>`)}
${many(6, (i) => `<g transform="translate(${-99 + 18 * i} ${30 + Math.sin(i) * 6})"><path d="M0 0l13 18" stroke="#b9d152" stroke-width="9"/>${circle(0, 0, 15, "#247038")}${circle(-7, -5, 9, "#479334")}${circle(5, -7, 10, "#609e32")}${circle(-2, -11, 8, "#87be3f")}</g>`)}
<path d="M-80 -14Q-92 -42 -62 -50Q-34 -69 -14 -43Q8 -20 -14 -5Q-35 16 -60 4Q-78 1 -80 -14" fill="#fffef0"/>
${circle(-41, -24, 20, "#ee9116")}${circle(-41, -27, 19, "#ffc428")}${circle(-47, -34, 4, "#ffeb8b")}
${many(24, (i) => circle(16 + rand() * 80, -30 + rand() * 62, 1.7, "#fff4ae"))}
</g></svg>`;
sharp(Buffer.from(food), { density: 180 }).png().toFile("public/meal.png");
require("esbuild").buildSync({
  entryPoints: ["app.js", "reports.js"],
  outdir: "public",
  external: ["/reports.js"],
  bundle: true,
  format: "esm",
  minify: true,
});
