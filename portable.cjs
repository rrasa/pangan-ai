const fs = require("fs"),
  path = require("path");
const read = (f) => fs.readFileSync("dist/" + f, "utf8");
const data = (f, type) =>
  "data:" + type + ";base64," + fs.readFileSync("dist/" + f).toString("base64");
let html = read("index.html");
const script = read(html.match(/src="\/(assets\/.*?js)"/)[1]),
  css = read(html.match(/href="\/(assets\/.*?css)"/)[1]).replace(
    /\/assets\/[\w-]+\.woff2/g,
    (f) => data(f.slice(1), "font/woff2"),
  );
const js =
  "window.PANGAN=[" +
  read("prices.json") +
  "," +
  read("map.json") +
  "];window.FOODS=" +
  JSON.stringify(
    Array.from({ length: 9 }, (_, k) =>
      data("food" + k + ".webp", "image/webp"),
    ),
  ) +
  ";";
html = html
  .replace(/<script .*?<\/script>/, "")
  .replace(/<link rel="stylesheet".*?>/, () => "<style>" + css + "</style>")
  .replace(
    "</body>",
    () =>
      "<script>" +
      js +
      '</script><script type="module">' +
      script.replace(/<\/script/gi, "<\\/script") +
      "</script></body>",
  );
fs.writeFileSync("PANGAN-AI.html", html);
