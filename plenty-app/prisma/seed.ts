import { readFileSync } from "node:fs";
import path from "node:path";
import { parse } from "csv-parse/sync";
import { prisma } from "../src/lib/prisma";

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

async function seedProducts() {
  const csvPath = path.join(
    __dirname,
    "data",
    "fruit_groente_kruiden_app_database_250.csv"
  );
  const raw = readFileSync(csvPath, "utf-8");
  const rows: CsvRow[] = parse(raw, {
    columns: true,
    skip_empty_lines: true,
    bom: true,
  });

  await prisma.product.deleteMany();

  for (const row of rows) {
    await prisma.product.create({
      data: {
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
      },
    });
  }

  console.log(`Seeded ${rows.length} products.`);
}

const KRUID_SUBCATEGORIES = [
  "Composietenfamilie",
  "Gemberfamilie",
  "Grassenfamilie",
  "Laurierfamilie",
  "Lipbloemigen",
  "Lissenfamilie",
  "Lookfamilie",
  "Mirtefamilie",
  "Nachtschadefamilie",
  "Peperfamilie",
  "Pruikenboomfamilie",
  "Schermbloemigen",
  "Schisandrafamilie",
];

const ALL_SUBCATEGORIES = [
  "Citrusvruchten",
  "Druiven",
  "Meloenen",
  "Pitvruchten",
  "Steenvruchten",
  "Tropisch en exotisch fruit",
  "Zachtfruit",
  "Bladgroenten",
  "Koolgewassen",
  "Paddenstoelen",
  "Peulvruchten",
  "Stengel- en stengelkruidgroenten",
  "Vruchtgroenten",
  "Wortel- en knolgewassen",
  "Zeegroenten",
  ...KRUID_SUBCATEGORIES,
];

type ChallengeSeed = {
  key: string;
  title: string;
  description: string;
  theme: string;
  icon: string;
  target: number;
  durationDays: number;
  criteriaType: string;
  criteriaParams: Record<string, unknown>;
  badge: { name: string; icon: string; benefitText: string };
};

const CHALLENGES: ChallengeSeed[] = [
  {
    key: "earth",
    title: "Earth Challenge",
    description: "Log 5 verschillende wortel- en knolgewassen.",
    theme: "elementen",
    icon: "🌍",
    target: 5,
    durationDays: 14,
    criteriaType: "subcategory_group_count",
    criteriaParams: { subcategories: ["Wortel- en knolgewassen"] },
    badge: {
      name: "Aardse Ontdekker",
      icon: "🌍",
      benefitText:
        "Wortels en knollen groeien ondergronds en brengen vaak andere vezels mee dan bovengronds fruit of groente — mooi voor variatie.",
    },
  },
  {
    key: "ocean",
    title: "Ocean Challenge",
    description: "Log 5 waterrijke producten (zeegroenten, meloenen, vruchtgroenten).",
    theme: "elementen",
    icon: "🌊",
    target: 5,
    durationDays: 14,
    criteriaType: "subcategory_group_count",
    criteriaParams: {
      subcategories: ["Zeegroenten", "Meloenen", "Vruchtgroenten"],
    },
    badge: {
      name: "Oceaan Ontdekker",
      icon: "🌊",
      benefitText:
        "Zeegroenten en waterrijke producten leveren andere voedingsstoffen dan de rest van je bord — een frisse aanvulling op je variatie.",
    },
  },
  {
    key: "sun",
    title: "Sun Challenge",
    description: "Log 5 zongerijpte zomervruchten.",
    theme: "elementen",
    icon: "☀️",
    target: 5,
    durationDays: 14,
    criteriaType: "subcategory_group_count",
    criteriaParams: { subcategories: ["Steenvruchten", "Zachtfruit", "Druiven"] },
    badge: {
      name: "Zon Ontdekker",
      icon: "☀️",
      benefitText:
        "Zomerfruit zit vaak vol kleurstoffen (polyfenolen) die passen bij een gevarieerd voedingspatroon.",
    },
  },
  {
    key: "wind",
    title: "Wind Challenge",
    description: "Log 6 verschillende bladgroenten of kruiden.",
    theme: "elementen",
    icon: "🌬️",
    target: 6,
    durationDays: 14,
    criteriaType: "subcategory_group_count",
    criteriaParams: {
      subcategories: ["Bladgroenten", "Lipbloemigen", "Schermbloemigen", "Laurierfamilie"],
    },
    badge: {
      name: "Wind Ontdekker",
      icon: "🌬️",
      benefitText:
        "Bladgroenten en verse kruiden zijn licht maar dragen onevenredig veel bij aan de diversiteit van je bord.",
    },
  },
  {
    key: "rainbow_week",
    title: "Rainbow Week",
    description: "Log producten uit 6 verschillende subcategorieën in één week.",
    theme: "diversiteit",
    icon: "🌈",
    target: 6,
    durationDays: 7,
    criteriaType: "distinct_subcategory_count",
    criteriaParams: {},
    badge: {
      name: "Regenboogjager",
      icon: "🌈",
      benefitText:
        "Hoe meer verschillende plantenfamilies op je bord, hoe groter de kans dat je een breed scala aan vezels en plantenstoffen binnenkrijgt.",
    },
  },
  {
    key: "full_house",
    title: "Full House",
    description: "Log minstens één product uit élke subcategorie binnen een maand.",
    theme: "diversiteit",
    icon: "🏠",
    target: ALL_SUBCATEGORIES.length,
    durationDays: 30,
    criteriaType: "all_of_subcategories",
    criteriaParams: { subcategories: ALL_SUBCATEGORIES },
    badge: {
      name: "Full House Kampioen",
      icon: "🏠",
      benefitText:
        "Alle plantenfamilies geraakt in één maand — dit is de meest volledige vorm van variatie die Plenty kan meten.",
    },
  },
  {
    key: "underdog",
    title: "Underdog Challenge",
    description: "Probeer een subcategorie die je nog nooit hebt gelogd.",
    theme: "diversiteit",
    icon: "🐾",
    target: 1,
    durationDays: 30,
    criteriaType: "new_subcategory_count",
    criteriaParams: {},
    badge: {
      name: "Underdog",
      icon: "🐾",
      benefitText:
        "Nieuwe plantenfamilies uitproberen is de snelste manier om je microbioom aan onbekende vezels bloot te stellen.",
    },
  },
  {
    key: "seizoenspuzzel",
    title: "Seizoenspuzzel",
    description: "Log 5 producten die nu in het seizoen zijn.",
    theme: "seizoen",
    icon: "🧩",
    target: 5,
    durationDays: 14,
    criteriaType: "in_season_count",
    criteriaParams: {},
    badge: {
      name: "Seizoenspuzzelaar",
      icon: "🧩",
      benefitText:
        "Seizoensproducten zijn vaak vers geoogst en ondersteunen lokale, duurzame landbouw.",
    },
  },
  {
    key: "boerenmarkt",
    title: "Boerenmarkt Challenge",
    description: "Log 3 niet-standaard supermarktproducten (zeldzame tier).",
    theme: "seizoen",
    icon: "🚜",
    target: 3,
    durationDays: 14,
    criteriaType: "tier_count",
    criteriaParams: { tier: "zeldzaam" },
    badge: {
      name: "Boerenmarkt Bezoeker",
      icon: "🚜",
      benefitText:
        "Minder alledaagse producten brengen vaak plantenstoffen mee die je met een standaard boodschappenlijstje mist.",
    },
  },
  {
    key: "familie_fusion",
    title: "Familie Fusion",
    description: "Log samen als groep 15 punten.",
    theme: "sociaal",
    icon: "🏡",
    target: 15,
    durationDays: 14,
    criteriaType: "group_points_total",
    criteriaParams: {},
    badge: {
      name: "Familie Fusion",
      icon: "🏡",
      benefitText:
        "Samen eten en samen variëren maakt gezonde gewoontes makkelijker vol te houden.",
    },
  },
  {
    key: "kids_vs_ouders",
    title: "Kids vs Ouders",
    description: "Verzamel samen als groep 15 punten in deze vriendschappelijke strijd.",
    theme: "sociaal",
    icon: "👨‍👩‍👧",
    target: 15,
    durationDays: 14,
    criteriaType: "group_points_total",
    criteriaParams: {},
    badge: {
      name: "Kids vs Ouders Kampioen",
      icon: "👨‍👩‍👧",
      benefitText:
        "Een beetje gezonde competitie helpt het hele gezin om vaker iets nieuws te proberen.",
    },
  },
  {
    key: "maaltijd_chain",
    title: "Maaltijd Chain",
    description: "Log samen 3 gedeelde maaltijden binnen de groep.",
    theme: "sociaal",
    icon: "🍽️",
    target: 3,
    durationDays: 21,
    criteriaType: "shared_meal_count",
    criteriaParams: {},
    badge: {
      name: "Maaltijd Chain",
      icon: "🍽️",
      benefitText:
        "Samen koken en delen is een van de makkelijkste manieren om als groep meer variatie te eten.",
    },
  },
  {
    key: "eerste_keer_club",
    title: "Eerste Keer Club",
    description: "Log 3 producten die je nog nooit eerder hebt gegeten.",
    theme: "ontdek",
    icon: "🆕",
    target: 3,
    durationDays: 14,
    criteriaType: "first_time_count",
    criteriaParams: {},
    badge: {
      name: "Eerste Keer Club",
      icon: "🆕",
      benefitText:
        "Elk nieuw product is een nieuwe voedingsbron voor je microbioom — precies waar Plenty om draait.",
    },
  },
  {
    key: "az_challenge",
    title: "A-Z Challenge",
    description: "Log producten die met 15 verschillende letters beginnen.",
    theme: "ontdek",
    icon: "🔤",
    target: 15,
    durationDays: 30,
    criteriaType: "distinct_start_letters",
    criteriaParams: {},
    badge: {
      name: "A-Z Kenner",
      icon: "🔤",
      benefitText:
        "Van A tot Z eten voorkomt dat je in een sleur van dezelfde paar producten belandt.",
    },
  },
  {
    key: "kruidenmeester",
    title: "Kruidenmeester",
    description: "Log minstens één product uit elke kruidenfamilie.",
    theme: "ontdek",
    icon: "🌿",
    target: KRUID_SUBCATEGORIES.length,
    durationDays: 60,
    criteriaType: "all_of_subcategories",
    criteriaParams: { subcategories: KRUID_SUBCATEGORIES },
    badge: {
      name: "Kruidenmeester",
      icon: "🌿",
      benefitText:
        "Kruiden zijn qua gewicht klein maar bevatten geconcentreerde plantenstoffen — een efficiënte manier om te variëren.",
    },
  },
  {
    key: "vlam_7",
    title: "7-Daagse Vlam",
    description: "Log 7 dagen op rij een product dat je nog nooit eerder at.",
    theme: "streak",
    icon: "🔥",
    target: 7,
    durationDays: 10,
    criteriaType: "new_product_streak_days",
    criteriaParams: {},
    badge: {
      name: "7-Daagse Vlam",
      icon: "🔥",
      benefitText:
        "Zeven dagen achter elkaar iets nieuws proberen bouwt een gewoonte van nieuwsgierigheid op.",
    },
  },
  {
    key: "comeback",
    title: "Comeback Challenge",
    description: "Na een gemiste dag alsnog 3 producten loggen.",
    theme: "streak",
    icon: "↩️",
    target: 3,
    durationDays: 14,
    criteriaType: "comeback_after_miss",
    criteriaParams: {},
    badge: {
      name: "Comeback Kid",
      icon: "↩️",
      benefitText:
        "Een gemiste dag is geen mislukking — snel weer oppakken is wat op lange termijn telt.",
    },
  },
];

async function seedChallenges() {
  for (const c of CHALLENGES) {
    const badge = await prisma.badge.upsert({
      where: { key: c.key },
      update: {
        name: c.badge.name,
        icon: c.badge.icon,
        benefitText: c.badge.benefitText,
      },
      create: {
        key: c.key,
        name: c.badge.name,
        icon: c.badge.icon,
        benefitText: c.badge.benefitText,
      },
    });

    await prisma.challenge.upsert({
      where: { key: c.key },
      update: {
        title: c.title,
        description: c.description,
        theme: c.theme,
        icon: c.icon,
        target: c.target,
        durationDays: c.durationDays,
        criteriaType: c.criteriaType,
        criteriaParams: JSON.stringify(c.criteriaParams),
        badgeId: badge.id,
      },
      create: {
        key: c.key,
        title: c.title,
        description: c.description,
        theme: c.theme,
        icon: c.icon,
        target: c.target,
        durationDays: c.durationDays,
        criteriaType: c.criteriaType,
        criteriaParams: JSON.stringify(c.criteriaParams),
        badgeId: badge.id,
      },
    });
  }
  console.log(`Seeded ${CHALLENGES.length} challenges + badges.`);
}

async function main() {
  await seedProducts();
  await seedChallenges();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => process.exit(0));
