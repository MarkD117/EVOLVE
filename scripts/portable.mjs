// Inline the relative Vite build for an optional double-click, offline edition.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const read = (path, enc = "utf8") => readFileSync(join("dist", path), enc);
const data = (path, type) => "data:" + type + ";base64," + read(path, "base64");
const icon = data("helix.svg", "image/svg+xml");
const assets = readdirSync("dist/assets");
const bundle = (regex) => read("assets/" + assets.find((a) => regex.test(a)));
const worker = bundle(/^worker-.*\.js$/);
const main = bundle(/^index-.*\.js$/)
  .replace(
    /new URL\("worker-[^"]+\.js",import\.meta\.url\)\.href/,
    () =>
      `URL.createObjectURL(new Blob([${JSON.stringify(worker)}],{type:"text/javascript"}))`,
  )
  .replace(
    'import.meta.url),{type:"module"}',
    'import.meta.url),{type:"classic"}',
  )
  .replaceAll("./helix.svg", icon);
if (main.includes("worker-") && main.includes('.js",import.meta.url'))
  throw Error("Check the Vite worker URL");
const css = bundle(/\.css$/)
  .replace(
    /url\(\.?\/?([^)]*?\.woff2)\)/g,
    (_, name) => "url(" + data("assets/" + name, "font/woff2") + ")",
  )
  .replace(
    /url\([^)]*abyss\.png\)/g,
    () => "url(" + data("abyss.png", "image/png") + ")",
  );
const html = read("index.html")
  .replace("./helix.svg", icon)
  .replace(
    /<script type="module"[^>]*><\/script>/,
    () =>
      '<script type="module">' +
      main.replaceAll("</script", "<\\/script") +
      "</script>",
  )
  .replace(/<link rel="stylesheet"[^>]*>/, () => "<style>" + css + "</style>");
const credits = read("NOTICE.txt").replaceAll("--", "—");
writeFileSync("EVOLVE.html", html + "\n<!-- Third-party notices\n" + credits + "\n-->");
console.log(
  "Portable build ready · " + Math.round(html.length / 1024) + " KiB",
);
