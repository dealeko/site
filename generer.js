// Crée une page par produit, sitemap.xml et robots.txt à partir de index.html.
// Lancé automatiquement par Cloudflare avant chaque mise en ligne (voir wrangler.jsonc).
const fs = require("fs");
const SITE = "https://dealeko.fr";
const src = fs.readFileSync(__dirname + "/index.html", "utf8");
const pick = re => { const m = src.match(re); if (!m) throw new Error("Introuvable : " + re); return m[1]; };
const PRODUCTS = Function("return " + pick(/const PRODUCTS = (\[[\s\S]*?\n\s*\]);/))();
const VISUELS = Function("return " + pick(/const VISUELS = (\{[\s\S]*?\n\s*\});/))();
const slug = Function("return " + pick(/const slug = (.*);\r?\n/))();
const css = pick(/<style>([\s\S]*?)<\/style>/);
const icon = pick(/(<link rel="icon" href="[^"]*" \/>)/);

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const eur = v => v.toFixed(2).replace(".", ",") + " €";
const tri = p => [...p.offers].sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));

function page(p) {
  const offers = tri(p), best = offers[0].price;
  const url = `${SITE}/produits/${slug(p.name)}`;
  const title = `${p.name} : prix ${offers.map(o => o.merchant).join(", ")} | Dealeko`;
  const desc = best === null
    ? `${p.name} : ${p.note}. Voir le prix chez ${offers.map(o => o.merchant).join(", ")}.`
    : `${p.name} dès ${eur(best)} (prix relevé le ${p.checked}). ${p.note}.`;
  const autres = PRODUCTS.filter(x => x.type === p.type && x.id !== p.id);
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}" />
  <link rel="canonical" href="${url}" />
  ${icon}
  <style>${css}
    .fiche { max-width: 640px; margin: 24px auto; }
    .fiche h1 { font-size: 24px; margin: 0; }
    .fiche > .card + .note { margin-top: 14px; }
    .fil, .fil a, footer a { color: var(--muted); }
    .autres a { color: var(--cyan); }
  </style>
</head>
<body>
  <header><div class="container nav"><a class="brand" href="/"><span class="logo">⇄</span><span>DEALEKO</span></a></div></header>
  <main class="container fiche">
    <p class="fil"><a href="/">Accueil</a> › ${esc(p.category)}</p>
    <article class="card">
      <div class="card-visual"><svg viewBox="0 0 120 90" aria-hidden="true">${VISUELS[p.type] || ""}</svg><span>Illustration</span></div>
      <h1>${esc(p.name)}</h1>
      <p class="note">${esc(p.note)}</p>
      <div class="price-best">${best === null ? "Prix chez le marchand" : `Dès ${eur(best)} <span class="note" style="font-weight:400;">(relevé le ${p.checked})</span>`}</div>
      <div class="offers">
        ${offers.map(o => `<div class="offer-row"><span>${o.merchant}${o.price === null ? "" : ` — <strong>${eur(o.price)}</strong>`}</span><a href="${esc(o.url)}" target="_blank" rel="nofollow noopener">${o.price === null ? "Voir le prix →" : "Voir →"}</a></div>`).join("\n        ")}
      </div>
    </article>
    <p class="note">Les prix peuvent changer : le prix final est celui affiché par le marchand. Dealeko ne touche actuellement aucune commission sur ces liens.</p>
    ${autres.length ? `<h2>À comparer aussi</h2>
    <ul class="autres">
      ${autres.map(x => `<li><a href="/produits/${slug(x.name)}">${esc(x.name)}</a></li>`).join("\n      ")}
    </ul>` : ""}
  </main>
  <footer><div class="container">Dealeko (dealeko.fr), site non professionnel — Contact : <a href="mailto:contact@dealeko.fr">contact@dealeko.fr</a> — Hébergeur : Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, États-Unis.</div></footer>
</body>
</html>
`;
}

const slugs = PRODUCTS.map(p => slug(p.name));
if (new Set(slugs).size !== slugs.length) throw new Error("Deux produits ont la même adresse");
fs.rmSync(__dirname + "/produits", { recursive: true, force: true });
fs.mkdirSync(__dirname + "/produits");
PRODUCTS.forEach((p, i) => fs.writeFileSync(`${__dirname}/produits/${slugs[i]}.html`, page(p)));
fs.writeFileSync(__dirname + "/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  [SITE + "/", ...slugs.map(s => `${SITE}/produits/${s}`)].map(u => `  <url><loc>${u}</loc></url>`).join("\n") + "\n</urlset>\n");
fs.writeFileSync(__dirname + "/robots.txt", `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`${PRODUCTS.length} pages produit créées`);
