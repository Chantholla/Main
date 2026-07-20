"use client";

import { createContext, useCallback, useContext, useState } from "react";

export type Badge = { key: string; name: string; icon: string; benefitText: string };

const BadgeContext = createContext<{ showBadges: (badges: Badge[]) => void } | null>(null);

export function useBadgePopup() {
  const ctx = useContext(BadgeContext);
  if (!ctx) throw new Error("useBadgePopup must be used within BadgeProvider");
  return ctx;
}

const CONFETTI_COLORS = ["#3E8562", "#FF7A5C", "#2C7A82", "#E8A93B", "#8B5FBF"];

export function BadgeProvider({ children }: { children: React.ReactNode }) {
  const [queue, setQueue] = useState<Badge[]>([]);
  const current = queue[0] ?? null;

  const showBadges = useCallback((badges: Badge[]) => {
    if (badges.length === 0) return;
    setQueue((q) => [...q, ...badges]);
  }, []);

  const dismiss = () => setQueue((q) => q.slice(1));

  return (
    <BadgeContext.Provider value={{ showBadges }}>
      {children}
      {current && (
        <div
          className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center px-6"
          onClick={dismiss}
        >
          <div
            className="relative bg-bg-app rounded-3xl p-7 max-w-xs w-full text-center overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {Array.from({ length: 18 }).map((_, i) => (
              <span
                key={i}
                className="absolute top-[-14px] w-2 h-3.5 rounded-sm animate-[confetti-fall_1.9s_linear_forwards]"
                style={{
                  left: `${(i * 53) % 100}%`,
                  background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                  animationDelay: `${(i % 6) * 0.1}s`,
                }}
              />
            ))}
            <div className="text-6xl mb-2">{current.icon}</div>
            <p className="text-xs font-bold uppercase tracking-wide text-leaf-dark mb-1">
              Badge behaald!
            </p>
            <h2 className="font-display font-extrabold text-xl mb-2">{current.name}</h2>
            <p className="text-sm text-ink-soft mb-5">{current.benefitText}</p>
            <button
              onClick={dismiss}
              className="w-full bg-leaf text-white font-display font-bold rounded-2xl py-3 cursor-pointer"
            >
              Mooi zo!
            </button>
          </div>
        </div>
      )}
      <style jsx global>{`
        @keyframes confetti-fall {
          to {
            transform: translateY(340px) rotate(360deg);
            opacity: 0;
          }
        }
      `}</style>
    </BadgeContext.Provider>
  );
}
