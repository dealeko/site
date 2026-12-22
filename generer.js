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
  <header><div class="container nav"><a class="brand" href="/"><svg class="logo" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#g)"/><rect x="13" y="14" width="10" height="36" rx="5" fill="#fff" opacity=".55"/><rect x="27" y="24" width="10" height="26" rx="5" fill="#fff" opacity=".75"/><rect x="41" y="34" width="10" height="16" rx="5" fill="#fff"/></svg><span>Deal<span class="brand-eko">eko</span></span></a></div></header>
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
    ${p.type === "airfryer" ? `<p class="autres"><a href="${GUIDE}">Guide : quel airfryer pour 4 personnes ?</a></p>
    ` : ""}<p class="note">Les prix peuvent changer : le prix final est celui affiché par le marchand. Dealeko ne touche actuellement aucune commission sur ces liens.</p>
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

// ---- Guide d'achat : airfryer pour 4 personnes (prix repris de index.html) ----
const GUIDE = "/guides/airfryer-4-personnes";
function guide() {
  const titre = "Quel airfryer pour 4 personnes ?";
  const prod = id => { const p = PRODUCTS.find(x => x.id === id); return p && `<a href="/produits/${slug(p.name)}">${esc(p.name)}</a>`; };
  const choix = [
    [24, "Un seul bac, pour faire simple", "6 L, 9 programmes. Convient si vous cuisez surtout une chose à la fois."],
    [7, "Un seul bac avec fenêtre", "6,2 L, avec une fenêtre éclairée pour surveiller la cuisson."],
    [11, "Deux tiroirs et une fonction grill", "8,3 L. Pour cuire deux aliments en même temps et griller."],
    [8, "Un grand bac et un petit", "9 L, répartis en 6 L + 3 L : le plat dans l'un, l'accompagnement dans l'autre."],
    [10, "Deux tiroirs, moins de place sur le plan de travail", "9,5 L, avec les tiroirs l'un au-dessus de l'autre."],
  ].filter(c => prod(c[0]));
  const lignes = PRODUCTS.filter(p => p.type === "airfryer").map(p => ({ p, best: tri(p)[0].price }))
    .sort((a, b) => (a.best ?? Infinity) - (b.best ?? Infinity));
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${titre} | Dealeko</title>
  <meta name="description" content="Quelle capacité, un bac ou deux tiroirs : les repères pour choisir un airfryer pour 4 personnes, avec les prix relevés chez les marchands." />
  <link rel="canonical" href="${SITE}${GUIDE}" />
  ${icon}
  <style>${css}
    .guide { max-width: 680px; margin: 24px auto; line-height: 1.6; }
    .guide h1 { font-size: 28px; line-height: 1.25; }
    .guide h2 { font-size: 20px; margin-top: 32px; }
    .guide a, footer a { color: var(--cyan); }
    .guide table { width: 100%; border-collapse: collapse; }
    .guide td, .guide th { text-align: left; padding: 9px 6px; border-bottom: 1px solid var(--border); }
    .guide td:last-child, .guide th:last-child { white-space: nowrap; text-align: right; }
  </style>
</head>
<body>
  <header><div class="container nav"><a class="brand" href="/"><svg class="logo" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#g)"/><rect x="13" y="14" width="10" height="36" rx="5" fill="#fff" opacity=".55"/><rect x="27" y="24" width="10" height="26" rx="5" fill="#fff" opacity=".75"/><rect x="41" y="34" width="10" height="16" rx="5" fill="#fff"/></svg><span>Deal<span class="brand-eko">eko</span></span></a></div></header>
  <main class="container guide">
    <p class="note"><a href="/">Accueil</a> › Guides</p>
    <h1>${titre}</h1>
    <p><strong>En bref :</strong> visez au moins <strong>6 litres</strong>. Si vous voulez cuire le plat et l'accompagnement en même temps, prenez un modèle à <strong>deux compartiments</strong>, plutôt de 8 litres ou plus.</p>
    <h2>Un bac ou deux ?</h2>
    <p><strong>Un seul bac</strong> : plus simple, pratique pour une grande quantité d'un même aliment.</p>
    <p><strong>Deux compartiments</strong> : deux aliments en même temps, mais chaque compartiment est plus petit. Pour 4 personnes, vérifiez la taille de chacun, pas seulement le total.</p>
    <h2>Notre sélection selon votre besoin</h2>
    ${choix.map(c => `<h3>${c[1]}</h3>
    <p>${prod(c[0])} — ${c[2]}</p>`).join("\n    ")}
    <h2>Les prix</h2>
    <table>
      <tr><th>Modèle</th><th>Dès</th></tr>
      ${lignes.map(l => `<tr><td>${prod(l.p.id)}<br /><span class="note">${l.best === null ? "" : "relevé le " + l.p.checked}</span></td><td>${l.best === null ? "voir le marchand" : eur(l.best)}</td></tr>`).join("\n      ")}
    </table>
    <h2>Avant d'acheter</h2>
    <p>Mesurez la place disponible sur votre plan de travail, et regardez si les bacs passent au lave-vaisselle sur la fiche du marchand.</p>
    <p class="note">Ce guide s'appuie sur les caractéristiques annoncées des produits : nous ne les avons pas testés. Dealeko ne touche actuellement aucune commission sur les liens vers les marchands.</p>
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
fs.rmSync(__dirname + "/guides", { recursive: true, force: true });
fs.mkdirSync(__dirname + "/guides");
fs.writeFileSync(__dirname + GUIDE + ".html", guide());
PRODUCTS.forEach((p, i) => fs.writeFileSync(`${__dirname}/produits/${slugs[i]}.html`, page(p)));
fs.writeFileSync(__dirname + "/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  [SITE + "/", SITE + GUIDE, ...slugs.map(s => `${SITE}/produits/${s}`)].map(u => `  <url><loc>${u}</loc></url>`).join("\n") + "\n</urlset>\n");
fs.writeFileSync(__dirname + "/robots.txt", `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`${PRODUCTS.length} pages produit créées`);
