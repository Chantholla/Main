import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parse } from "csv-parse/sync";

type CsvRow = {
  naam: string;
  emoji: string;
  categorie: string;
  subcategorie: string;
  tier: string;
  seizoen_start_maand: string;
  seizoen_eind_maand: string;
  seizoen_tekst: string;
  voordeel_1: string;
  voordeel_2: string;
  microbioom_tip: string;
};

const csvPath = path.join(__dirname, "..", "prisma", "data", "fruit_groente_kruiden_app_database_250.csv");
const raw = readFileSync(csvPath, "utf-8");
const rows: CsvRow[] = parse(raw, { columns: true, skip_empty_lines: true, bom: true });

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const seen = new Map<string, number>();
const products = rows.map((row) => {
  const base = slugify(row.naam);
  const count = seen.get(base) ?? 0;
  seen.set(base, count + 1);
  const id = count === 0 ? base : `${base}-${count}`;
  return {
    id,
    naam: row.naam.trim(),
    emoji: row.emoji.trim(),
    categorie: row.categorie.trim(),
    subcategorie: row.subcategorie.trim(),
    tier: row.tier.trim(),
    seizoenStartMaand: parseInt(row.seizoen_start_maand, 10),
    seizoenEindMaand: parseInt(row.seizoen_eind_maand, 10),
    seizoenTekst: row.seizoen_tekst.trim(),
    voordeel1: row.voordeel_1.trim(),
    voordeel2: row.voordeel_2.trim(),
    microbioomTip: row.microbioom_tip.trim(),
  };
});

const outPath = path.join(__dirname, "..", "..", "docs", "data", "products.json");
writeFileSync(outPath, JSON.stringify(products));
console.log(`Wrote ${products.length} products to ${outPath}`);

const subcatsByCat: Record<string, Set<string>> = {};
for (const p of products) {
  subcatsByCat[p.categorie] ??= new Set();
  subcatsByCat[p.categorie].add(p.subcategorie);
}
for (const [cat, subs] of Object.entries(subcatsByCat)) {
  console.log(cat, subs.size, [...subs].sort());
}
