const os = require("node:os"),
  qr = require("qrcode");
const interfaces = os.networkInterfaces();
const keys = Object.keys(interfaces).sort(
  (a, b) => Number(/wi-?fi/i.test(b)) - Number(/wi-?fi/i.test(a)),
);
const ip = keys
  .filter((k) => !/virtual|vethernet|vpn/i.test(k))
  .flatMap((k) => interfaces[k])
  .find(
    (n) =>
      n.family === "IPv4" &&
      !n.internal &&
      /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address),
  )?.address;
if (!ip)
  throw Error(
    "Conecte o computador a uma rede Wi-Fi privada e tente novamente.",
  );
process.env.HOST = ip;
process.env.PORT = "4318";
const link = "http://" + ip + ":4318";
require("./server.js");
qr.toString(link, { type: "terminal", small: true }).then((code) =>
  console.log(
    "\nUse somente em Wi-Fi privado de confiança. HTTP sem criptografia.\nAbra a câmera do celular e leia o código.\n" +
      code +
      "\n" +
      link +
      "\nMantenha esta janela aberta. Feche para encerrar o acesso pela rede.",
  ),
);
