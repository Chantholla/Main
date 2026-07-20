"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { logoutAction } from "@/lib/actions/auth";
import { PushSubscribeButton } from "@/components/PushSubscribeButton";

type Settings = {
  name: string;
  email: string;
  darkMode: boolean;
  largerText: boolean;
  notifDailyReminder: boolean;
  notifNewChallenge: boolean;
  notifGroupActivity: boolean;
};

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`w-10 h-6 rounded-full text-[0.6rem] font-bold text-white cursor-pointer transition-colors ${
        on ? "bg-leaf" : "bg-[#C7CFC9]"
      }`}
    >
      {on ? "Aan" : "Uit"}
    </button>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center gap-2 py-2.5">{children}</div>;
}

export function ProfileClient({ initial }: { initial: Settings }) {
  const router = useRouter();
  const [settings, setSettings] = useState(initial);
  const [editField, setEditField] = useState<"name" | "email" | "password" | null>(null);
  const [showPoints, setShowPoints] = useState(false);

  async function patch(data: Partial<Settings> & { currentPassword?: string; newPassword?: string }) {
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      const updated = await res.json();
      setSettings((s) => ({ ...s, ...updated }));
      router.refresh();
      return null;
    }
    const err = await res.json();
    return err.error as string;
  }

  return (
    <div className="pb-4">
      <div className="text-center pt-4 mb-2">
        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-leaf to-teal flex items-center justify-center text-xl font-extrabold text-white mx-auto mb-2">
          {settings.name ? settings.name[0]?.toUpperCase() : "A"}
        </div>
        <div className="font-display font-extrabold text-lg">{settings.name || "Account"}</div>
        <div className="text-xs text-ink-soft">{settings.email}</div>
      </div>

      <div className="text-xs font-bold text-ink-soft mt-4 mb-1.5">Weergave</div>
      <div className="card px-3.5">
        <Row>
          <span className="flex-1 text-sm font-semibold">🌙 Donkere modus</span>
          <Toggle on={settings.darkMode} onClick={() => patch({ darkMode: !settings.darkMode })} />
        </Row>
        <div className="h-px bg-line" />
        <Row>
          <span className="flex-1 text-sm font-semibold">🔠 Grotere tekst</span>
          <Toggle
            on={settings.largerText}
            onClick={() => patch({ largerText: !settings.largerText })}
          />
        </Row>
      </div>

      <div className="text-xs font-bold text-ink-soft mt-4 mb-1.5">Account</div>
      <div className="card px-3.5">
        <button
          onClick={() => setEditField("name")}
          className="w-full flex items-center py-2.5 cursor-pointer text-left"
        >
          <span className="flex-1 text-sm font-semibold">Naam wijzigen</span>
          <span className="text-ink-soft">›</span>
        </button>
        <div className="h-px bg-line" />
        <button
          onClick={() => setEditField("email")}
          className="w-full flex items-center py-2.5 cursor-pointer text-left"
        >
          <span className="flex-1 text-sm font-semibold">E-mailadres wijzigen</span>
          <span className="text-ink-soft">›</span>
        </button>
        <div className="h-px bg-line" />
        <button
          onClick={() => setEditField("password")}
          className="w-full flex items-center py-2.5 cursor-pointer text-left"
        >
          <span className="flex-1 text-sm font-semibold">Wachtwoord wijzigen</span>
          <span className="text-ink-soft">›</span>
        </button>
        <div className="h-px bg-line" />
        <button
          onClick={() => setShowPoints(true)}
          className="w-full flex items-center py-2.5 cursor-pointer text-left"
        >
          <span className="flex-1 text-sm font-semibold">ℹ️ Punten uitleg</span>
          <span className="text-ink-soft">›</span>
        </button>
      </div>

      <div className="text-xs font-bold text-ink-soft mt-4 mb-1.5">Meldingen</div>
      <div className="card px-3.5">
        <Row>
          <span className="flex-1 text-sm font-semibold">Dagelijkse herinnering</span>
          <Toggle
            on={settings.notifDailyReminder}
            onClick={() => patch({ notifDailyReminder: !settings.notifDailyReminder })}
          />
        </Row>
        <div className="h-px bg-line" />
        <Row>
          <span className="flex-1 text-sm font-semibold">Nieuwe challenges</span>
          <Toggle
            on={settings.notifNewChallenge}
            onClick={() => patch({ notifNewChallenge: !settings.notifNewChallenge })}
          />
        </Row>
        <div className="h-px bg-line" />
        <Row>
          <span className="flex-1 text-sm font-semibold">Groep-activiteit</span>
          <Toggle
            on={settings.notifGroupActivity}
            onClick={() => patch({ notifGroupActivity: !settings.notifGroupActivity })}
          />
        </Row>
      </div>
      <p className="text-xs text-ink-soft mt-2 mb-1.5">
        Deze voorkeuren bepalen of Plenty een melding naar dit apparaat stuurt. Schakel
        meldingen hieronder ook in de browser in om ze daadwerkelijk te ontvangen.
      </p>
      <PushSubscribeButton />

      <div className="text-xs font-bold text-ink-soft mt-4 mb-1.5">Binnenkort beschikbaar</div>
      <div className="card px-3.5">
        <Row>
          <span className="flex-1 text-sm font-semibold opacity-60">
            📷 Foto herkenning bij loggen
          </span>
        </Row>
        <div className="h-px bg-line" />
        <Row>
          <span className="flex-1 text-sm font-semibold opacity-60">
            🍳 Receptsuggesties op basis van ingrediënten
          </span>
        </Row>
      </div>

      <div className="text-xs font-bold text-ink-soft mt-4 mb-1.5">Juridisch</div>
      <div className="card px-3.5">
        <Link href="/privacy" className="w-full flex items-center py-2.5">
          <span className="flex-1 text-sm font-semibold">Privacybeleid</span>
          <span className="text-ink-soft">›</span>
        </Link>
        <div className="h-px bg-line" />
        <Link href="/terms" className="w-full flex items-center py-2.5">
          <span className="flex-1 text-sm font-semibold">Algemene voorwaarden</span>
          <span className="text-ink-soft">›</span>
        </Link>
      </div>

      <form action={logoutAction}>
        <button
          type="submit"
          className="w-full text-sm font-bold rounded-2xl py-3 mt-5 cursor-pointer"
          style={{ color: "#B5443A", border: "1.5px solid #F4CFC9" }}
        >
          Uitloggen
        </button>
      </form>

      {editField && (
        <EditSheet
          field={editField}
          current={settings}
          onClose={() => setEditField(null)}
          onSave={patch}
        />
      )}

      {showPoints && <PointsSheet onClose={() => setShowPoints(false)} />}
    </div>
  );
}

function EditSheet({
  field,
  current,
  onClose,
  onSave,
}: {
  field: "name" | "email" | "password";
  current: Settings;
  onClose: () => void;
  onSave: (data: Partial<Settings> & { currentPassword?: string; newPassword?: string }) => Promise<string | null>;
}) {
  const [name, setName] = useState(current.name);
  const [email, setEmail] = useState(current.email);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    setError(null);
    let err: string | null = null;
    if (field === "name") err = await onSave({ name });
    if (field === "email") err = await onSave({ email });
    if (field === "password") err = await onSave({ currentPassword, newPassword });
    setSaving(false);
    if (err) setError(err);
    else onClose();
  }

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/50 flex items-end justify-center"
      onClick={onClose}
    >
      <div
        className="bg-bg-app w-full max-w-md rounded-t-[28px] p-5 pb-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1.5 bg-line rounded-full mx-auto mb-3.5" />
        <h2 className="font-display font-extrabold text-lg mb-3">
          {field === "name" && "Naam wijzigen"}
          {field === "email" && "E-mailadres wijzigen"}
          {field === "password" && "Wachtwoord wijzigen"}
        </h2>
        {field === "name" && (
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border-[1.5px] border-line rounded-xl px-3 py-2.5 text-sm outline-none"
            autoFocus
          />
        )}
        {field === "email" && (
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border-[1.5px] border-line rounded-xl px-3 py-2.5 text-sm outline-none"
            autoFocus
          />
        )}
        {field === "password" && (
          <div className="space-y-2">
            <input
              type="password"
              placeholder="Huidig wachtwoord"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full border-[1.5px] border-line rounded-xl px-3 py-2.5 text-sm outline-none"
              autoFocus
            />
            <input
              type="password"
              placeholder="Nieuw wachtwoord (min. 8 tekens)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full border-[1.5px] border-line rounded-xl px-3 py-2.5 text-sm outline-none"
            />
          </div>
        )}
        {error && <p className="text-coral text-xs font-medium mt-2">{error}</p>}
        <button
          disabled={saving}
          onClick={save}
          className="w-full bg-leaf text-white font-display font-bold rounded-2xl py-3.5 mt-4 cursor-pointer disabled:opacity-50"
        >
          {saving ? "Bezig..." : "Opslaan"}
        </button>
      </div>
    </div>
  );
}

function PointsSheet({ onClose }: { onClose: () => void }) {
  const rows = [
    { pts: "+1", title: "Veelvoorkomend", sub: "Bijv. tomaat, banaan, ui — altijd verkrijgbaar" },
    { pts: "+2", title: "Zeldzaam of exotisch", sub: "Minder gebruikelijk in de winkel" },
    { pts: "+3", title: "In seizoen", sub: "Lokaal en nu in seizoen — beter voor milieu én smaak" },
    { pts: "+5", title: "Bonus: nieuw voor jou", sub: "De eerste keer dat je iets logt, bovenop de basiswaarde" },
  ];
  return (
    <div
      className="fixed inset-0 z-[80] bg-black/50 flex items-end justify-center"
      onClick={onClose}
    >
      <div
        className="bg-bg-app w-full max-w-md rounded-t-[28px] p-5 pb-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1.5 bg-line rounded-full mx-auto mb-3.5" />
        <h2 className="font-display font-extrabold text-lg mb-1">
          Hoeveel punten levert iets op? 🏆
        </h2>
        <p className="text-xs text-ink-soft mb-3">
          Hoe zeldzamer of seizoensgebonden, hoe meer het oplevert.
        </p>
        <div className="card px-3.5">
          {rows.map((r, i) => (
            <div key={r.pts}>
              {i > 0 && <div className="h-px bg-line" />}
              <div className="flex items-center gap-3 py-2.5">
                <span className="w-9 h-9 rounded-full bg-[#FFF3E6] text-[#B5651D] font-extrabold text-xs flex items-center justify-center shrink-0">
                  {r.pts}
                </span>
                <div>
                  <div className="text-sm font-bold">{r.title}</div>
                  <div className="text-xs text-ink-soft">{r.sub}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-ink-soft mt-3">
          Je ziet de puntenwaarde altijd vooraf op elk product, zodat je weet wat iets oplevert
          vóórdat je tikt.
        </p>
      </div>
    </div>
  );
}
