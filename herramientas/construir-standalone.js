// ============================================================
//  CONSTRUYE vacaciones-standalone.html
//  Mete el CSS y el JavaScript dentro del propio HTML, para tener un único
//  archivo que funciona con doble clic, sin servidor y sin internet.
//
//  Cómo ejecutarlo:  node herramientas/construir-standalone.js
//  Hay que hacerlo cada vez que se toque el HTML, el CSS o el JavaScript.
// ============================================================
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const leer = f => fs.readFileSync(path.join(ROOT, f), "utf8");

const CSS = ["tema.css", "landing.css", "styles.css"];
const JS  = ["IMG/madera3.js", "landing.js", "config.js", "store.js", "app.js"];

let html = leer("index.html");

for (const f of CSS){
  const re = new RegExp('<link rel="stylesheet" href="' + f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '[^"]*" />');
  if (!re.test(html)) throw new Error("No encuentro el enlace a " + f + " en index.html");
  html = html.replace(re, () => "<style>\n" + leer(f) + "\n</style>");
}
for (const f of JS){
  const re = new RegExp('<script src="' + f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '[^"]*"></script>');
  if (!re.test(html)) throw new Error("No encuentro el enlace a " + f + " en index.html");
  html = html.replace(re, () => "<script>\n" + leer(f) + "\n</script>");
}

// Sin archivos externos, la CSP con 'self' bloquearía los scripts en línea.
html = html.replace(/\s*<meta http-equiv="Content-Security-Policy"[\s\S]*?\/>\n/, "\n");

for (const f of [...CSS, ...JS]){
  if (html.includes('href="' + f) || html.includes('src="' + f))
    throw new Error("Ha quedado enlazado por fuera: " + f);
}

fs.writeFileSync(path.join(ROOT, "vacaciones-standalone.html"), html);
console.log("vacaciones-standalone.html escrito:", html.length, "bytes");
