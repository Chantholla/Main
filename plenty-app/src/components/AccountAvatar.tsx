"use client";

import Link from "next/link";

export function AccountAvatar({ name }: { name: string }) {
  const initial = name ? name.trim()[0]?.toUpperCase() : "A";
  return (
    <Link
      href="/profile"
      className="w-[34px] h-[34px] rounded-full bg-gradient-to-br from-leaf to-teal flex items-center justify-center text-[0.9rem] text-white font-extrabold shrink-0"
    >
      {initial}
    </Link>
  );
}
