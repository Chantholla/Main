import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();
}

export async function POST(req: NextRequest) {
  await requireUser();
  const { transcript } = await req.json();
  if (typeof transcript !== "string" || !transcript.trim()) {
    return NextResponse.json({ recognized: [], unrecognized: [] });
  }

  const phrases = transcript
    .split(/,| en |\n/gi)
    .map((p: string) => p.trim())
    .filter(Boolean);

  const allProducts = await prisma.product.findMany();
  const normalized = allProducts.map((p) => ({ product: p, norm: normalize(p.naam) }));

  const recognized: typeof allProducts = [];
  const unrecognized: string[] = [];

  for (const phrase of phrases) {
    const np = normalize(phrase);
    const matches = normalized.filter(
      (n) => n.norm.includes(np) || np.includes(n.norm.split(" – ")[0].split(" ")[0])
    );
    if (matches.length > 0) {
      matches.sort((a, b) => a.norm.length - b.norm.length);
      if (!recognized.find((r) => r.id === matches[0].product.id)) {
        recognized.push(matches[0].product);
      }
    } else {
      unrecognized.push(phrase);
    }
  }

  return NextResponse.json({ recognized, unrecognized });
}
