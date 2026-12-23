#!/usr/bin/env node
/**
 * Build src/data/courses.json (course code → title) from the FFCS CSVs bundled in
 * AmazeCC's public/ffcs/. Only CODE and TITLE are kept — no faculty/room data.
 *
 *   node scripts/build-catalogue.mjs ../AmazeCC/public/ffcs
 *
 * Sources: VIT FFCS reports shipped with AmazeCC, and CodeChef VIT's FFCS-inator
 * catalogue (MIT © 2025 CodeChef-VIT, https://github.com/CodeChefVIT/ffcs).
 */
import fs from "node:fs";
import path from "node:path";

const dir = process.argv[2] ?? "../AmazeCC/public/ffcs";

function parseCsv(text) {
  const rows = [];
  let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const titles = new Map();
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".csv") && !f.startsWith("mock"))) {
  const [header, ...rows] = parseCsv(fs.readFileSync(path.join(dir, f), "utf8"));
  const h = header.map((x) => x.trim().toUpperCase());
  const ci = h.findIndex((x) => x === "CODE" || x === "COURSE CODE");
  const ti = h.findIndex((x) => x === "TITLE" || x === "COURSE TITLE");
  if (ci < 0 || ti < 0) continue;
  for (const r of rows) {
    const code = r[ci]?.trim().toUpperCase();
    const title = r[ti]?.trim().replace(/\s+/g, " ");
    if (code && title && /^[A-Z]{3,5}\d{3,4}[A-Z]?$/.test(code) && !titles.has(code)) titles.set(code, title);
  }
}

const out = Object.fromEntries([...titles].sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync("src/data/courses.json", JSON.stringify(out));
console.log(`${titles.size} courses → src/data/courses.json`);
