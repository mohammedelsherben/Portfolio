// Generates the static pages from content.mjs. No dependencies.
// Run: node build.mjs   (then commit the generated HTML)
import { mkdirSync, writeFileSync } from "node:fs";
import { site, ui, lead, projects, scenarios, cases } from "./content.mjs";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const ext = (href, body, cls = "") => `<a${cls ? ` class="${cls}"` : ""} href="${esc(href)}" target="_blank" rel="noopener">${body}</a>`;
// Latin names inside Arabic text need their own direction and font.
const name = (s, lang) => (lang === "ar" && /^[\x20-\x7e]+$/.test(s) ? `<bdi lang="en">${esc(s)}</bdi>` : esc(s));

const home_ = (lang) => (lang === "en" ? "/en/" : "/");
const slug = (id) => cases.find((c) => c.id === id).slug;
const page = (id, lang) => `${home_(lang)}work/${slug(id)}/`;

const FONTS = "https://fonts.googleapis.com/css2?family=Alexandria:wght@300&family=IBM+Plex+Sans+Arabic:wght@400;600&family=Hanken+Grotesk:ital,wght@0,300;0,400;0,600;1,300&display=swap";

// JSON inside <script> must not be able to close the tag.
const json = (data) => JSON.stringify(data).replace(/</g, "\\u003c");

function personSchema(lang, t) {
  const other = ui[lang === "ar" ? "en" : "ar"];
  return {
    "@type": "Person", "@id": `${site.origin}/#person`, name: t.name, alternateName: other.name, jobTitle: t.role,
    url: site.origin + home_(lang), image: `${site.origin}/profile.jpg`,
    sameAs: site.links.filter((l) => !["Email", "WhatsApp"].includes(l.label)).map((l) => l.href),
  };
}

function head(lang, t, path) {
  const url = (l) => site.origin + (l === "en" ? "/en" : "") + path;
  return `<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(t.title)}</title>
  <meta name="description" content="${esc(t.description)}">
  <meta name="theme-color" content="#F4FBFB">
  <link rel="canonical" href="${url(lang)}">
  <link rel="alternate" hreflang="ar" href="${url("ar")}">
  <link rel="alternate" hreflang="en" href="${url("en")}">
  <link rel="alternate" hreflang="x-default" href="${url("ar")}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${esc(ui[lang].name)}">
  <meta property="og:title" content="${esc(t.title)}">
  <meta property="og:description" content="${esc(t.description)}">
  <meta property="og:url" content="${url(lang)}">
  <meta property="og:locale" content="${lang === "ar" ? "ar_EG" : "en_US"}">
  <meta property="og:image" content="${site.origin}/images/og/${t.og}-${lang}.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(t.title)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/images/icon-96.png" type="image/png" sizes="96x96">
  <link rel="apple-touch-icon" href="/images/icon-180.png">
  <script type="application/ld+json">${json({ "@context": "https://schema.org", "@graph": t.schema })}</script>
  <script src="/boot.js"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="${esc(FONTS)}">
  <link rel="stylesheet" href="/theme.css">
  <link rel="stylesheet" href="/style.css">
</head>`;
}

function header(lang, t, path, base = "") {
  const other = lang === "ar" ? "en" : "ar";
  return `<header class="nav">
    <a class="brand" href="${lang === "en" ? "/en/" : "/"}">${esc(t.name)}</a>
    <nav id="menu" aria-label="${esc(t.menu)}">
      ${t.nav.map(([href, label]) => `<a href="${base}${href}">${esc(label)}</a>`).join("\n      ")}
    </nav>
    <div class="tools">
      <a class="tool" data-lang="${other}" lang="${other}" hreflang="${other}" href="${other === "en" ? "/en" : ""}${path}">${esc(t.otherLang)}</a>
      <button class="tool" id="theme-btn" type="button" aria-label="${esc(t.theme)}" aria-pressed="false">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg>
      </button>
      <button class="tool menu-btn" type="button" aria-controls="menu" aria-expanded="false" data-open="${esc(t.menu)}" data-close="${esc(t.close)}">${esc(t.menu)}</button>
    </div>
  </header>`;
}

const PANEL = `<div class="panel" aria-hidden="true"><i></i></div>`;

function front(lang, t) {
  return `<section class="front" id="home">
      <div class="who">
        <h1>${t.hello.map((w) => `<span>${esc(w)}</span>`).join(" ")}</h1>
        <p class="role">${esc(t.role)}</p>
        <p class="promise">${esc(t.headline.join(" "))}</p>
        <p class="cta"><a class="btn" href="#projects">${esc(t.seeWork)}</a> <a class="text-link" href="#contact">${esc(t.workTogether)}</a></p>
        <ul class="quick">
          ${site.links.slice(0, 4).map((l) => `<li>${ext(l.href, l.label)}</li>`).join("\n          ")}
          <li class="clock" data-clock="${lang}">${esc(t.city)} <time></time></li>
        </ul>
      </div>
      <div class="portrait">
        ${PANEL}
        <img src="/profile.jpg" width="500" height="632" alt="${esc(t.photoAlt)}" fetchpriority="high">
      </div>
    </section>`;
}

const intro = (lang, t) => `<section class="intro">
      <div id="about">
        <h2>${esc(t.aboutTitle)}</h2>
        <p>${esc(t.aboutText)}</p>
      </div>
      <div id="projects">
        <h2>${esc(t.nav[0][1])}</h2>
        <ul class="work-list">
          ${[lead, ...projects].map((p) => `<li><a href="${page(p.id, lang)}"><span><strong>${name(p[lang].name, lang)}</strong> <span class="kind">${esc(p[lang].kind)}</span></span> <small class="pill">${esc(p[lang].status)}</small></a></li>`).join("\n          ")}
        </ul>
      </div>
    </section>

    <section class="facts">
      <div>
        <h2>${esc(t.educationTitle)}</h2>
        <ul>${t.education.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      </div>
      <div id="skills">
        <h2>${esc(t.skillsTitle)}</h2>
        <ul>${t.skills.map(([k, v]) => `<li>${esc(k)}: <bdi lang="en">${esc(v)}</bdi></li>`).join("")}</ul>
      </div>
      <div>
        <h2>${esc(t.buildTitle)}</h2>
        <ul>${t.services.map(([h]) => `<li>${esc(h)}</li>`).join("")}</ul>
      </div>
    </section>`;

function leadProject(lang, t) {
  const l = lead[lang];
  return `<section class="lead" id="coach" aria-labelledby="lead-title">
      ${PANEL}
      <figure><img src="/images/coach-2160.webp" srcset="/images/coach-960.webp 960w, /images/coach-2160.webp 2160w" sizes="(min-width: 900px) 940px, 94vw" width="2160" height="1350" alt="${esc(l.alt)}" loading="lazy" decoding="async"></figure>
      <div class="lead-text">
        <div><h2 id="lead-title">${name(l.name, lang)}</h2><p>${esc(l.kind)}</p></div>
        <p class="cta"><a class="btn btn-light" href="${page("coach", lang)}">${esc(t.read)}</a> ${ext(lead.url, esc(t.visit), "text-link")}</p>
      </div>
    </section>

    <section class="story">
      <h3>${esc(l.title)}</h3>
      <div class="story-cols">
        ${l.columns.map(([h, p]) => `<div><h4>${esc(h)}</h4><p>${esc(p)}</p></div>`).join("\n        ")}
      </div>
    </section>`;
}

const img = (src, w, h, alt, extra = "") => `<img src="/images/${src}" width="${w}" height="${h}" alt="${esc(alt)}" loading="lazy" decoding="async"${extra}>`;
const set = (base, small, large, sizes) => ` srcset="/images/${base}-${small}.webp ${small}w, /images/${base}-${large}.webp ${large}w" sizes="${sizes}"`;

// Each project gets its own composition; see .work-* in style.css.
const media = {
  rad: (p) => `<figure class="shot">${img("rad-1600.webp", 1600, 645, p.alt, set("rad", 800, 1600, "(min-width: 900px) 62vw, 94vw"))}</figure>`,
  iron: (p, l) => `<figure class="wide">${img(`iron-${l}-2160.webp`, 2160, 1035, p.alt, set(`iron-${l}`, 960, 2160, "100vw"))}</figure>
        <figure class="inset">${img(`dash-${l}-900.webp`, 900, 532, "")}</figure>`,
  hetta: (p) => `<div class="phones"><figure>${img("hetta-home-640.webp", 640, 1385, p.alt)}</figure><figure>${img("hetta-menu-640.webp", 640, 1385, "")}</figure></div>`,
  studio: (p, l) => `<figure class="shot">${img(`studio-${l}-1600.webp`, 1600, 1041, p.alt, set(`studio-${l}`, 800, 1600, "(min-width: 900px) 62vw, 94vw"))}</figure>`,
};

const works = (lang, t) => projects.map((p) => `<article class="work work-${p.id}" id="${p.id}">
      <div class="work-text">
        <p><small class="pill">${esc(p[lang].status)}</small></p>
        <h2>${name(p[lang].name, lang)}</h2>
        <p>${esc(p[lang].text)}</p>
        <p class="story-foot"><bdi lang="en">${esc(p.stack)}</bdi> <a class="text-link" href="${page(p.id, lang)}">${esc(t.read)}</a> ${ext(p.url, esc(t.visit), "text-link")}</p>
      </div>
      ${media[p.id](p[lang], lang)}
    </article>`).join("\n\n    ");

const services = (t) => `<section class="services" id="services">
      <h2>${esc(t.servicesTitle)}</h2>
      <div class="service-cols">
        ${t.services.map(([h, p, items]) => `<div><h3>${esc(h)}</h3><p>${esc(p)}</p><ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></div>`).join("\n        ")}
      </div>
    </section>`;

function demo(lang, t) {
  const s = scenarios[0];
  const data = { you: t.demoYou, agent: t.demoAgent, list: scenarios.map((x) => ({ user: x.user[lang], steps: x.steps[lang], reply: x.reply[lang] })) };
  return `<section class="demo" id="demo">
      <div class="demo-intro">
        <h2>${esc(t.demoTitle)}</h2>
        <p>${esc(t.demoNote)}</p>
        <div class="picks" role="group" aria-label="${esc(t.demoPick)}">
          ${scenarios.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${i === 0}">${esc(x.label[lang])}</button>`).join("\n          ")}
        </div>
        ${ext(projects.find((p) => p.id === "rad").url, esc(t.demoReal), "text-link")}
      </div>
      <div class="log">
        <div class="msg user"><small>${esc(t.demoYou)}</small><p>${esc(s.user[lang])}</p></div>
        <ol class="steps">${s.steps[lang].map((x) => `<li class="done">${esc(x)}</li>`).join("")}</ol>
        <div class="msg agent"><small>${esc(t.demoAgent)}</small><p>${esc(s.reply[lang])}</p></div>
      </div>
      <script type="application/json" id="scenarios">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
    </section>`;
}

const process = (t) => `<section class="process" id="process">
      <h2>${esc(t.processTitle)}</h2>
      <ol>
        ${t.process.map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("\n        ")}
      </ol>
    </section>`;

const contact = (t) => `<section class="contact" id="contact">
      <h2>${esc(t.contactTitle)}</h2>
      <p>${esc(t.contactText)}</p>
      <ul class="main-links">
        ${site.links.slice(0, 2).map((l) => `<li>${ext(l.href, l.label)}</li>`).join("\n        ")}
      </ul>
      <ul class="more-links">
        ${site.links.slice(2).map((l) => `<li>${ext(l.href, l.label, "text-link")}</li>`).join("\n        ")}
      </ul>
    </section>`;

function shell(lang, t, path, main, base = "", cls = "") {
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}">
${head(lang, t, path)}
<body${cls ? ` class="${cls}"` : ""}>
  <a class="skip" href="#main">${esc(t.skip)}</a>
  <div class="progress" aria-hidden="true"></div>
  ${header(lang, t, path, base)}
  <main id="main">
    ${main}
  </main>
  <footer>
    <nav aria-label="${esc(t.name)}">${t.nav.map(([href, label]) => `<a href="${base}${href}">${esc(label)}</a>`).join(" ")}</nav>
    <p>© <span data-year>${new Date().getFullYear()}</span> ${esc(t.name)}. ${esc(t.rights)}</p>
  </footer>
  <script src="/vendor/gsap.min.js" defer></script>
  <script src="/vendor/ScrollTrigger.min.js" defer></script>
  <script src="/vendor/lenis.min.js" defer></script>
  <script src="/motion.js" defer></script>
</body>
</html>
`;
}

const home = (lang) => {
  const t = ui[lang];
  const meta = { ...t, og: "home", schema: [
    { "@type": "WebSite", "@id": `${site.origin}/#site`, name: t.name, url: site.origin + home_(lang), inLanguage: lang, publisher: { "@id": `${site.origin}/#person` } },
    personSchema(lang, t),
  ] };
  return shell(lang, meta, "/", [front(lang, t), intro(lang, t), leadProject(lang, t), works(lang, t), services(t), demo(lang, t), process(t), contact(t)].join("\n    "), "", "home");
};

function project(c, lang) {
  const t = ui[lang];
  const p = { ...projects.find((x) => x.id === c.id), ...c };
  const d = { ...projects.find((x) => x.id === c.id)?.[lang], ...c[lang] };
  const next = cases[(cases.indexOf(c) + 1) % cases.length];
  const nextName = next[lang].name ?? projects.find((x) => x.id === next.id)[lang].name;
  const hero = c.hero?.(lang);
  const pictures = c.images(lang).map(([src, w, h], i) => `<figure>${hero ? img(src, w, h, d.imageAlts[i]) : `<img src="/images/${src}" width="${w}" height="${h}" alt="${esc(d.imageAlts[i])}"${i ? "" : ' fetchpriority="high"'}>`}</figure>`).join("");
  const main = `<article class="case case-${c.id}">
      <div class="case-top">
      ${PANEL}
      <header class="case-head">
        <p><a class="text-link" href="${home_(lang)}#projects">${esc(t.allWork)}</a></p>
        <h1>${name(d.name, lang)}</h1>
        <p class="case-kind">${esc(d.kind)}</p>
        <p class="case-meta"><small class="pill">${esc(d.status)}</small> <bdi lang="en">${esc(p.stack)}</bdi></p>
        <p class="cta">${ext(p.url, esc(t.visit), "btn")}</p>
      </header>
      ${hero ? `<figure class="case-hero"><img src="/images/${hero[0]}"${set(hero[0].replace(/-\d+\.webp$/, ""), hero[3], hero[1], "(min-width: 1240px) 1240px, 94vw")} width="${hero[1]}" height="${hero[2]}" alt="${esc(d.alt)}" fetchpriority="high"></figure>` : `<div class="case-pictures"${c.id === "hetta" ? ` tabindex="0" role="group" aria-label="${esc(d.name)}"` : ""}>${pictures}</div>`}
      </div>
      <div class="case-why">
        <section><h2>${esc(t.problem)}</h2><p>${esc(d.problem)}</p></section>
        <section><h2>${esc(t.solution)}</h2><p>${esc(d.solution)}</p></section>
      </div>
      <div class="case-more">
      <section class="case-built">
        <h2>${esc(t.built)}</h2>
        <dl>
          ${d.rows.map(([h, x]) => `<div><dt>${esc(h)}</dt><dd>${esc(x)}</dd></div>`).join("\n          ")}
        </dl>
      </section>
      ${hero ? `<div class="case-pictures"${c.id === "hetta" ? ` tabindex="0" role="group" aria-label="${esc(d.name)}"` : ""}>${pictures}</div>` : ""}
      </div>
    </article>
    <a class="next" href="${page(next.id, lang)}"><span>${esc(t.next)}</span><strong>${name(nextName, lang)}</strong></a>`;
  const meta = { ...t, title: `${d.name} | ${t.name}`, description: d.solution, og: c.id, schema: [
    { "@type": "CreativeWork", name: d.name, description: d.solution, url: site.origin + page(c.id, lang), sameAs: p.url, inLanguage: lang, creator: { "@id": `${site.origin}/#person` } },
    personSchema(lang, t),
    { "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: t.name, item: site.origin + home_(lang) },
      { "@type": "ListItem", position: 2, name: d.name, item: site.origin + page(c.id, lang) },
    ] },
  ] };
  return shell(lang, meta, `/work/${c.slug}/`, main, home_(lang), "case-page");
}

function write(path, html) {
  const file = new URL(`.${path}index.html`, import.meta.url);
  mkdirSync(new URL(".", file), { recursive: true });
  writeFileSync(file, html);
}
for (const lang of ["ar", "en"]) {
  write(home_(lang), home(lang));
  for (const c of cases) write(page(c.id, lang), project(c, lang));
}

// Not-found page: one file for both languages.
const lost = ["ar", "en"].map((l) => `<section lang="${l}" dir="${l === "ar" ? "rtl" : "ltr"}">
      <h1>${esc(ui[l].lost)}</h1>
      <p><a class="btn" href="${home_(l)}">${esc(ui[l].backHome)}</a></p>
    </section>`).join("\n    ").replace(/<h1>(.*?)<\/h1>(?![\s\S]*<h1>)/, "<h2>$1</h2>");
writeFileSync(new URL("./404.html", import.meta.url), `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${esc(ui.ar.lost)} | ${esc(ui.ar.name)}</title>
  <link rel="icon" href="/images/icon-96.png" type="image/png" sizes="96x96">
  <script src="/boot.js"></script>
  <link rel="stylesheet" href="${esc(FONTS)}">
  <link rel="stylesheet" href="/theme.css">
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <main class="lost">
    ${lost}
  </main>
</body>
</html>
`);

const paths = ["/", ...cases.map((c) => `/work/${c.slug}/`)];
const full = (l, path) => site.origin + (l === "en" ? "/en" : "") + path;
writeFileSync(new URL("./sitemap.xml", import.meta.url), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${paths.flatMap((path) => ["ar", "en"].map((l) => `  <url><loc>${full(l, path)}</loc>${["ar", "en"].map((a) => `<xhtml:link rel="alternate" hreflang="${a}" href="${full(a, path)}"/>`).join("")}</url>`)).join("\n")}
</urlset>
`);
writeFileSync(new URL("./robots.txt", import.meta.url), `User-agent: *\nAllow: /\n\nSitemap: ${site.origin}/sitemap.xml\n`);
console.log(`Built ${2 * (cases.length + 1)} pages`);
