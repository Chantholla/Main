export default function PrivacyPage() {
  return (
    <div className="flex-1 px-6 py-10 max-w-lg mx-auto text-sm leading-relaxed">
      <h1 className="font-display font-extrabold text-2xl mb-4">Privacyverklaring</h1>
      <p className="text-ink-soft mb-4">
        Laatst bijgewerkt: juli 2026. Dit is een minimale privacyverklaring voor de
        kleinschalige lokale beta-test van Plenty. Voordat Plenty breder wordt uitgerold,
        wordt deze tekst uitgebreid en juridisch getoetst.
      </p>
      <h2 className="font-display font-bold text-lg mt-6 mb-2">Welke gegevens verzamelen we?</h2>
      <p className="mb-4">
        We bewaren je naam, e-mailadres, een gehasht wachtwoord, en de producten die je logt
        (inclusief tijdstip). Als je in een groep zit, zien groepsleden je naam, streak,
        laatst-actief-status en de producten die je recent hebt gelogd.
      </p>
      <h2 className="font-display font-bold text-lg mt-6 mb-2">Waarom?</h2>
      <p className="mb-4">
        Uitsluitend om de app te laten werken: je voortgang bijhouden, badges en challenges
        berekenen, en groepsfuncties mogelijk maken. We verkopen of delen je gegevens niet met
        derden.
      </p>
      <h2 className="font-display font-bold text-lg mt-6 mb-2">Bewaartermijn</h2>
      <p className="mb-4">
        Zolang je account bestaat. Je kunt op elk moment vragen om je gegevens te laten
        verwijderen door contact op te nemen met de beheerder van deze test.
      </p>
      <h2 className="font-display font-bold text-lg mt-6 mb-2">Geen medisch advies</h2>
      <p>
        Plenty doet geen medische beloftes. De voordelen-teksten en microbioom-tips zijn
        voorzichtig en associatief geformuleerd, en zijn geen vervanging voor medisch of
        diëtistisch advies.
      </p>
    </div>
  );
}
