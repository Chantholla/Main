"use client";

import { useEffect, useState } from "react";
import { AccountAvatar } from "@/components/AccountAvatar";
import { useBadgePopup, type Badge } from "@/components/BadgeProvider";

type Group = { id: string; name: string; inviteCode: string };
type Member = {
  userId: string;
  name: string;
  value: number;
  rank: number;
  catchUp: string;
  lastActive: string | null;
};
type ActiveChallenge = {
  id: string;
  title: string;
  icon: string;
  description: string;
  progress: number;
  target: number;
} | null;
type SharedMeal = {
  id: string;
  loggedByName: string;
  createdAt: string;
  items: { id: string; naam: string; emoji: string }[];
  participants: string[];
};
type GroupDetail = {
  group: Group;
  memberCount: number;
  members: Member[];
  activeChallenge: ActiveChallenge;
  recentMeals: SharedMeal[];
};

type LB = "week" | "month" | "year" | "improved-w" | "improved-m";
const LB_OPTIONS: { key: LB; label: string }[] = [
  { key: "week", label: "Wekelijks" },
  { key: "month", label: "Maandelijks" },
  { key: "year", label: "Jaarlijks" },
  { key: "improved-w", label: "↑ Verbeterd (wk)" },
  { key: "improved-m", label: "↑ Verbeterd (mnd)" },
];

function timeAgo(iso: string | null) {
  if (!iso) return "nog nooit actief";
  const d = new Date(iso);
  const today = new Date();
  const days = Math.round(
    (new Date(today.toDateString()).getTime() - new Date(d.toDateString()).getTime()) / 86400000
  );
  if (days <= 0) return "actief vandaag";
  if (days === 1) return "actief gisteren";
  return `actief ${days} dagen geleden`;
}

export function GroupClient({
  userId,
  userName,
  groups: initialGroups,
  initialDetail,
}: {
  userId: string;
  userName: string;
  groups: Group[];
  initialDetail: GroupDetail | null;
}) {
  const [groups, setGroups] = useState(initialGroups);
  const [activeGroupId, setActiveGroupId] = useState(initialGroups[0]?.id ?? null);
  const [detail, setDetail] = useState(initialDetail);
  const [lb, setLb] = useState<LB>("week");
  const [showSwitch, setShowSwitch] = useState(false);
  const [showManage, setShowManage] = useState(false);
  const [showMealBuilder, setShowMealBuilder] = useState(false);
  const [memberDetailId, setMemberDetailId] = useState<string | null>(null);
  const { showBadges } = useBadgePopup();

  async function loadDetail(groupId: string, leaderboard: LB) {
    const res = await fetch(`/api/groups/${groupId}?leaderboard=${leaderboard}`);
    if (res.ok) setDetail(await res.json());
  }

  useEffect(() => {
    if (!activeGroupId) return;
    const t = setTimeout(() => loadDetail(activeGroupId, lb), 0);
    return () => clearTimeout(t);
  }, [activeGroupId, lb]);

  async function refreshGroups() {
    const res = await fetch("/api/groups");
    const data = await res.json();
    setGroups(data.groups);
    return data.groups as Group[];
  }

  if (!activeGroupId || !detail) {
    return (
      <EmptyGroupState
        userName={userName}
        onCreated={async (group) => {
          await refreshGroups();
          setActiveGroupId(group.id);
        }}
      />
    );
  }

  return (
    <div className="pb-4">
      <div className="flex items-center gap-2.5 pt-2">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-leaf to-teal flex items-center justify-center text-xl shrink-0">
          🏡
        </div>
        <button
          onClick={() => setShowSwitch(true)}
          className="flex-1 text-left min-w-0 cursor-pointer"
        >
          <div className="font-display font-extrabold text-base truncate">{detail.group.name}</div>
          <div className="text-xs text-ink-soft">{detail.memberCount} leden</div>
        </button>
        <button
          onClick={() => setShowSwitch(true)}
          className="text-xs font-bold text-leaf-dark bg-[#F1FAF3] rounded-full px-2.5 py-1.5 shrink-0 cursor-pointer"
        >
          🔀 Wissel
        </button>
        <button
          onClick={() => setShowManage(true)}
          className="w-[34px] h-[34px] rounded-full card flex items-center justify-center text-sm shrink-0 cursor-pointer"
        >
          ⚙️
        </button>
        <AccountAvatar name={userName} />
      </div>

      {detail.activeChallenge && (
        <div className="card p-3.5 mt-3">
          <div className="flex items-center justify-between mb-1.5">
            <div className="text-xs font-bold">
              {detail.activeChallenge.icon} {detail.activeChallenge.title} — samen doel
            </div>
            <div className="text-xs font-extrabold text-leaf-dark">
              {detail.activeChallenge.progress} / {detail.activeChallenge.target}
            </div>
          </div>
          <div className="relative h-3 bg-line rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.min(100, (detail.activeChallenge.progress / detail.activeChallenge.target) * 100)}%`,
                background:
                  detail.activeChallenge.progress >= detail.activeChallenge.target
                    ? "linear-gradient(90deg,#3E8562,#2E6B4C)"
                    : "linear-gradient(90deg,#E8A93B,#D69433)",
              }}
            />
          </div>
          <div className="text-[0.7rem] text-ink-soft mt-1.5">{detail.activeChallenge.description}</div>
        </div>
      )}
      {!detail.activeChallenge && (
        <a
          href="/challenges"
          className="card p-3.5 mt-3 block text-xs text-ink-soft cursor-pointer"
        >
          Nog geen groepschallenge actief — <span className="font-bold text-leaf-dark">kies er een</span>
        </a>
      )}

      <div className="flex gap-2 overflow-x-auto pb-1 mt-4">
        {LB_OPTIONS.map((o) => (
          <button
            key={o.key}
            onClick={() => setLb(o.key)}
            className={`shrink-0 text-xs font-bold px-3 py-1.5 rounded-full border-[1.5px] cursor-pointer ${
              lb === o.key ? "bg-leaf text-white border-leaf" : "bg-white border-line text-ink"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>

      <div className="mt-3">
        {detail.members.map((m) => (
          <button
            key={m.userId}
            onClick={() => setMemberDetailId(m.userId)}
            className="w-full card p-3 mb-2 flex items-center gap-3 cursor-pointer text-left"
          >
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-leaf to-teal flex items-center justify-center text-sm font-extrabold text-white shrink-0">
              {m.name[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold truncate">
                #{m.rank} {m.name} {m.userId === userId && "(jij)"}
              </div>
              <div className="text-[0.7rem] text-ink-soft">{timeAgo(m.lastActive)}</div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-sm font-extrabold">{m.value} pt</div>
              <div className="text-[0.65rem] text-ink-soft">{m.catchUp}</div>
            </div>
          </button>
        ))}
      </div>

      <button
        onClick={() => setShowMealBuilder(true)}
        className="w-full bg-leaf text-white font-display font-bold rounded-2xl py-3.5 mt-3 cursor-pointer"
      >
        + Gedeelde maaltijd toevoegen
      </button>

      <div className="font-display font-bold text-sm mt-5 mb-1.5">Onlangs gedeeld</div>
      {detail.recentMeals.length === 0 && (
        <p className="text-xs text-ink-soft">Nog geen gedeelde maaltijden.</p>
      )}
      {detail.recentMeals.map((meal) => (
        <div key={meal.id} className="card p-3.5 mb-2">
          <div className="text-xs font-bold">
            {meal.loggedByName} logde {meal.items.map((i) => `${i.emoji} ${i.naam}`).join(", ")}
          </div>
          <div className="text-[0.7rem] text-ink-soft mt-1">
            Voor {meal.participants.join(", ")} ·{" "}
            {new Date(meal.createdAt).toLocaleDateString("nl-NL", { day: "numeric", month: "short" })}
          </div>
        </div>
      ))}

      {showSwitch && (
        <SwitchGroupSheet
          groups={groups}
          activeGroupId={activeGroupId}
          onSelect={(id) => {
            setActiveGroupId(id);
            setShowSwitch(false);
          }}
          onCreated={async (group) => {
            const newGroups = await refreshGroups();
            setGroups(newGroups);
            setActiveGroupId(group.id);
            setShowSwitch(false);
          }}
          onClose={() => setShowSwitch(false)}
        />
      )}

      {showManage && (
        <ManageGroupSheet
          detail={detail}
          userId={userId}
          onClose={() => setShowManage(false)}
          onRenamed={() => loadDetail(activeGroupId, lb)}
          onMemberRemoved={() => loadDetail(activeGroupId, lb)}
          onLeft={async () => {
            setShowManage(false);
            const newGroups = await refreshGroups();
            setActiveGroupId(newGroups[0]?.id ?? null);
            setDetail(null);
          }}
        />
      )}

      {memberDetailId && (
        <MemberDetailSheet
          groupId={activeGroupId}
          memberId={memberDetailId}
          onClose={() => setMemberDetailId(null)}
        />
      )}

      {showMealBuilder && (
        <MealBuilderSheet
          groupId={activeGroupId}
          members={detail.members}
          onClose={() => setShowMealBuilder(false)}
          onLogged={(badges) => {
            setShowMealBuilder(false);
            if (badges.length) showBadges(badges);
            loadDetail(activeGroupId, lb);
          }}
        />
      )}
    </div>
  );
}

function EmptyGroupState({
  userName,
  onCreated,
}: {
  userName: string;
  onCreated: (group: Group) => void;
}) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("Mijn groep");

  async function create() {
    const res = await fetch("/api/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();
    onCreated(data.group);
  }

  return (
    <div className="pb-4">
      <div className="flex items-center justify-between pt-2 pb-1">
        <div className="font-display font-extrabold text-xl">Groep</div>
        <AccountAvatar name={userName} />
      </div>
      <div className="text-5xl text-center mt-8 mb-2">🏡</div>
      <h1 className="font-display font-extrabold text-lg text-center mb-1">Nog geen groep</h1>
      <p className="text-sm text-ink-soft text-center mb-4">
        Maak hier je groep aan en nodig je gezin of vrienden uit om samen aan variatie te bouwen.
      </p>
      {creating ? (
        <div className="flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="flex-1 border-[1.5px] border-line rounded-xl px-3 py-2.5 text-sm outline-none"
          />
          <button
            onClick={create}
            className="text-sm font-bold text-white bg-leaf rounded-xl px-4 cursor-pointer"
          >
            Aanmaken
          </button>
        </div>
      ) : (
        <button
          onClick={() => setCreating(true)}
          className="w-full bg-leaf text-white font-display font-bold rounded-2xl py-3.5 cursor-pointer"
        >
          + Maak je groep aan
        </button>
      )}

      <div className="text-xs font-bold text-ink-soft mt-6 mb-1.5">Nog geen Plenty?</div>
      <div className="card p-3.5 flex items-center gap-3">
        <span className="text-2xl">📲</span>
        <div>
          <div className="text-xs font-bold">Download Plenty</div>
          <div className="text-[0.7rem] text-ink-soft">Beschikbaar in de App Store</div>
        </div>
      </div>
    </div>
  );
}

function SwitchGroupSheet({
  groups,
  activeGroupId,
  onSelect,
  onCreated,
  onClose,
}: {
  groups: Group[];
  activeGroupId: string;
  onSelect: (id: string) => void;
  onCreated: (group: Group) => void;
  onClose: () => void;
}) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");

  async function create() {
    const res = await fetch("/api/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();
    onCreated(data.group);
  }

  return (
    <Sheet onClose={onClose}>
      <h2 className="font-display font-extrabold text-lg mb-1">Wissel groep 🔀</h2>
      <p className="text-xs text-ink-soft mb-3">Je kunt in meerdere groepen tegelijk zitten.</p>
      {groups.map((g) => (
        <button
          key={g.id}
          onClick={() => onSelect(g.id)}
          className={`w-full text-left text-sm font-bold rounded-2xl py-3 px-3.5 mb-2 cursor-pointer border-[1.5px] ${
            g.id === activeGroupId ? "border-leaf bg-[#F1FAF3]" : "border-line bg-bg-card"
          }`}
        >
          {g.name} {g.id === activeGroupId && "· actief"}
        </button>
      ))}
      {creating ? (
        <div className="flex gap-2 mt-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Naam nieuwe groep"
            className="flex-1 border-[1.5px] border-line rounded-xl px-3 py-2.5 text-sm outline-none"
            autoFocus
          />
          <button
            disabled={!name.trim()}
            onClick={create}
            className="text-sm font-bold text-white bg-leaf rounded-xl px-4 cursor-pointer disabled:opacity-50"
          >
            Maken
          </button>
        </div>
      ) : (
        <button
          onClick={() => setCreating(true)}
          className="w-full bg-bg-card border-[1.5px] border-line font-display font-bold rounded-2xl py-3 cursor-pointer"
        >
          + Nieuwe groep
        </button>
      )}
    </Sheet>
  );
}

function ManageGroupSheet({
  detail,
  userId,
  onClose,
  onRenamed,
  onMemberRemoved,
  onLeft,
}: {
  detail: GroupDetail;
  userId: string;
  onClose: () => void;
  onRenamed: () => void;
  onMemberRemoved: () => void;
  onLeft: () => void;
}) {
  const [name, setName] = useState(detail.group.name);
  const [copied, setCopied] = useState(false);
  const inviteLink = `plenty.app/join/${detail.group.inviteCode}`;

  return (
    <Sheet onClose={onClose}>
      <h2 className="font-display font-extrabold text-lg mb-3">Groep beheren ⚙️</h2>

      <div className="text-xs font-bold text-ink-soft mb-1.5">Uitnodigingslink</div>
      <div className="flex items-center gap-2 bg-bg-app rounded-xl px-3 py-2.5 mb-2">
        <span className="flex-1 text-xs truncate">{inviteLink}</span>
        <button
          onClick={async () => {
            await navigator.clipboard.writeText(inviteLink);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="text-xs font-extrabold text-leaf-dark shrink-0 cursor-pointer"
        >
          {copied ? "Gekopieerd!" : "Kopieer"}
        </button>
      </div>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(`Doe mee met mijn groep op Plenty: ${inviteLink}`)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="block text-center text-sm font-bold bg-bg-card border-[1.5px] border-line rounded-2xl py-3 mb-4 cursor-pointer"
      >
        💬 Uitnodigen via WhatsApp
      </a>

      <div className="text-xs font-bold text-ink-soft mb-1.5">Groepsnaam</div>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="w-full border-[1.5px] border-line rounded-xl px-3 py-2.5 text-sm outline-none mb-2"
      />
      <button
        onClick={async () => {
          await fetch(`/api/groups/${detail.group.id}/rename`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name }),
          });
          onRenamed();
        }}
        className="w-full bg-bg-card border-[1.5px] border-line font-bold text-sm rounded-2xl py-2.5 mb-4 cursor-pointer"
      >
        Naam opslaan
      </button>

      <div className="text-xs font-bold text-ink-soft mb-1.5">Leden</div>
      {detail.members.map((m) => (
        <div key={m.userId} className="flex items-center justify-between py-1.5">
          <span className="text-sm font-semibold">
            {m.name} {m.userId === userId && "(jij)"}
          </span>
          {m.userId !== userId && (
            <button
              onClick={async () => {
                await fetch(`/api/groups/${detail.group.id}/members/${m.userId}`, {
                  method: "DELETE",
                });
                onMemberRemoved();
              }}
              className="text-xs text-coral font-bold cursor-pointer"
            >
              Verwijder
            </button>
          )}
        </div>
      ))}

      <button
        onClick={async () => {
          await fetch(`/api/groups/${detail.group.id}/leave`, { method: "POST" });
          onLeft();
        }}
        className="w-full text-sm font-bold rounded-2xl py-3 mt-4 cursor-pointer"
        style={{ color: "#B5443A", border: "1.5px solid #F4CFC9" }}
      >
        Verlaat groep
      </button>
    </Sheet>
  );
}

function MemberDetailSheet({
  groupId,
  memberId,
  onClose,
}: {
  groupId: string;
  memberId: string;
  onClose: () => void;
}) {
  const [data, setData] = useState<{
    name: string;
    streak: number;
    lastActive: string | null;
    recentLogs: { id: string; naam: string; emoji: string; loggedFor: string }[];
  } | null>(null);

  useEffect(() => {
    fetch(`/api/groups/${groupId}/members/${memberId}`)
      .then((r) => r.json())
      .then(setData);
  }, [groupId, memberId]);

  return (
    <Sheet onClose={onClose}>
      {data && (
        <>
          <div className="text-center mb-3">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-leaf to-teal flex items-center justify-center text-xl font-extrabold text-white mx-auto mb-2">
              {data.name[0]?.toUpperCase()}
            </div>
            <div className="font-display font-extrabold text-lg">{data.name}</div>
            <div className="text-xs text-ink-soft">
              🔥 {data.streak} {data.streak === 1 ? "dag" : "dagen"} op rij · {timeAgo(data.lastActive)}
            </div>
          </div>
          <div className="text-xs font-bold text-ink-soft mb-1.5">Deze week gegeten</div>
          {data.recentLogs.length === 0 && (
            <p className="text-xs text-ink-soft">Nog niets gelogd deze week.</p>
          )}
          {data.recentLogs.map((l) => (
            <div key={l.id} className="flex items-center gap-2 py-1.5">
              <span className="text-lg">{l.emoji}</span>
              <span className="text-sm font-semibold">{l.naam}</span>
            </div>
          ))}
        </>
      )}
    </Sheet>
  );
}

type Product = { id: string; naam: string; emoji: string; tier: string };

function MealBuilderSheet({
  groupId,
  members,
  onClose,
  onLogged,
}: {
  groupId: string;
  members: Member[];
  onClose: () => void;
  onLogged: (badges: Badge[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [selected, setSelected] = useState<Product[]>([]);
  const [participants, setParticipants] = useState<Set<string>>(
    new Set(members.map((m) => m.userId))
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!query.trim()) return;
    const t = setTimeout(async () => {
      const res = await fetch(`/api/products/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      setResults(data.products);
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  async function confirm() {
    setSaving(true);
    const res = await fetch(`/api/groups/${groupId}/shared-meals`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productIds: selected.map((p) => p.id),
        participantIds: Array.from(participants),
      }),
    });
    const data = await res.json();
    onLogged(data.newBadges ?? []);
  }

  return (
    <Sheet onClose={onClose}>
      <h2 className="font-display font-extrabold text-lg mb-1">Nieuwe maaltijd</h2>
      <p className="text-xs text-ink-soft mb-3">Selecteer wat erin zit en voor wie.</p>

      <div className="text-xs font-bold text-ink-soft mb-1.5">Producten</div>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {selected.map((p) => (
          <span
            key={p.id}
            onClick={() => setSelected(selected.filter((s) => s.id !== p.id))}
            className="text-xs bg-bg-card border border-line rounded-full px-2 py-1 cursor-pointer"
          >
            {p.emoji} {p.naam} ✕
          </span>
        ))}
      </div>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Zoek producten..."
        className="w-full border-[1.5px] border-line rounded-xl px-3 py-2.5 text-sm outline-none"
      />
      {results.length > 0 && (
        <div className="max-h-32 overflow-y-auto mt-1.5">
          {results.map((p) => (
            <div
              key={p.id}
              onClick={() => {
                if (!selected.find((s) => s.id === p.id)) setSelected([...selected, p]);
                setQuery("");
                setResults([]);
              }}
              className="text-sm px-2 py-1.5 cursor-pointer hover:bg-bg-app rounded-lg"
            >
              {p.emoji} {p.naam}
            </div>
          ))}
        </div>
      )}

      <div className="text-xs font-bold text-ink-soft mt-4 mb-1.5">Wie at mee?</div>
      <div className="card p-1">
        {members.map((m) => (
          <label key={m.userId} className="flex items-center gap-2.5 px-3 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={participants.has(m.userId)}
              onChange={() => {
                const next = new Set(participants);
                if (next.has(m.userId)) next.delete(m.userId);
                else next.add(m.userId);
                setParticipants(next);
              }}
              className="accent-leaf w-4 h-4"
            />
            <span className="text-sm font-semibold">{m.name}</span>
          </label>
        ))}
      </div>

      <button
        disabled={selected.length === 0 || participants.size === 0 || saving}
        onClick={confirm}
        className="w-full bg-leaf text-white font-display font-bold rounded-2xl py-3.5 mt-4 cursor-pointer disabled:opacity-50"
      >
        {saving ? "Bezig..." : "Maaltijd toevoegen"}
      </button>
    </Sheet>
  );
}

function Sheet({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-[80] bg-black/50 flex items-end justify-center"
      onClick={onClose}
    >
      <div
        className="bg-bg-app w-full max-w-md rounded-t-[28px] p-5 pb-8 max-h-[85%] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1.5 bg-line rounded-full mx-auto mb-3.5" />
        {children}
      </div>
    </div>
  );
}
