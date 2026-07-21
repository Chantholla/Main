# Plenty — lokale beta

Plenty is een Nederlandstalige mobiele-web app die mensen helpt een gevarieerd dieet van
groente, fruit en kruiden op te bouwen via gamification. Dit is de lokaal-draaiende
beta-versie: één werkende app met een echte database en backend-logica, bedoeld om met een
kleine testgroep te draaien voordat er naar een cloud-hosted bredere beta wordt opgeschaald.

De klikbare mockup die als ontwerpreferentie diende staat in [`reference/plenty-mockup.html`](./reference/plenty-mockup.html).

## Tech stack

- **Next.js (App Router) + Tailwind CSS** — frontend en backend (API routes) in één project.
- **SQLite via Prisma ORM** — één lokaal databasebestand (`dev.db`), geen server of account
  nodig. Bewust gekozen boven Postgres/Supabase voor déze fase; Prisma maakt een latere
  overstap naar Postgres eenvoudig (schema + queries blijven vrijwel gelijk, alleen de
  datasource-provider en driver-adapter veranderen).
- **bcrypt + JWT-cookie** — simpele e-mail/wachtwoord-auth, wachtwoorden altijd gehasht.
- **Web Speech API** — browser-native spraakherkenning, geen API-key nodig.
- **Web Push (VAPID)** — browser-native pushmeldingen via een service worker, geen externe
  pushdienst nodig.

> **Let op — Next.js 16**: dit project gebruikt Next.js 16, dat een aantal breaking changes
> t.o.v. eerdere versies bevat (o.a. `middleware.ts` → `proxy.ts`, Prisma-client-config zonder
> `url` in `schema.prisma`, driver adapters i.p.v. een ingebouwde SQLite-driver). Zie
> `AGENTS.md` voor een pointer naar de meegeleverde Next.js-documentatie in `node_modules`.

## Lokaal starten

```bash
npm install
cp .env.example .env        # vul evt. je eigen secrets in, zie hieronder
npx prisma migrate deploy   # zet het databaseschema op (of: npx prisma migrate dev)
npm run db:seed             # importeert de 250 producten + challenges/badges uit de CSV
npm run dev
```

Open <http://localhost:3000>. Maak een account aan via de registratiepagina (dit is een
kleinschalige test — er zit geen uitnodigingscode-check achter, iedereen met toegang tot de
URL kan een account maken).

### Omgevingsvariabelen (`.env`)

| Variabele | Nodig voor | Opmerking |
|---|---|---|
| `DATABASE_URL` | Prisma/SQLite | standaard `file:./dev.db`, prima om te laten staan |
| `JWT_SECRET` | sessies | genereer je eigen met het commando in `.env.example` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | pushmeldingen | genereer met `node -e "console.log(require('web-push').generateVAPIDKeys())"`. Zonder deze keys werkt de rest van de app gewoon door, maar blijven pushmeldingen uit. |
| `VAPID_SUBJECT` | pushmeldingen | een `mailto:` of `https://` contact-URL, vereist door het Web Push protocol |
| `DAILY_REMINDER_HOUR` | pushmeldingen | optioneel, standaard `18` (24-uursnotatie, lokale servertijd) |

## Database opnieuw seeden

Het CSV-bestand met de 250 producten staat in [`prisma/data/fruit_groente_kruiden_app_database_250.csv`](./prisma/data/fruit_groente_kruiden_app_database_250.csv).
Subcategorieën, seizoenen en puntenwaardes worden dynamisch uit dit bestand en de
`tier`-kolom afgeleid — er staat niets hardcoded.

- **Alleen producten/challenges opnieuw seeden** (bestaande gebruikers/logs blijven staan):
  ```bash
  npm run db:seed
  ```
- **Volledig schone database** (verwijdert alle gebruikers, logs, groepen, etc.):
  ```bash
  npm run db:reset
  ```

Om de brondata bij te werken: vervang het CSV-bestand in `prisma/data/` en run `npm run db:seed`
opnieuw — het seed-script (`prisma/seed.ts`) leest kolommen dynamisch in, dus nieuwe
subcategorieën verschijnen automatisch in de filters, het dashboard en Ontdekken.

## Toegang geven aan je testgroep

Standaard draait de app alleen op `localhost`. Twee opties om buiten je eigen netwerk
te testen, zonder iets de cloud in te hoeven:

1. **Zelfde wifi-netwerk**: start de dev-server en deel je lokale IP, bijvoorbeeld
   `http://192.168.1.23:3000` (te vinden met `ipconfig`/`ifconfig`, of Next.js print het
   "Network" adres zelf bij het starten van `npm run dev`).

   **Belangrijk**: Next's dev-server accepteert in development standaard alleen
   requests met host `localhost` — een ander adres krijgt wel de pagina te zien, maar
   zonder dat de knoppen werken (geen hydration, geen foutmelding, gewoon een dode
   pagina). Zet je LAN-IP daarom in `next.config.ts` bij `allowedDevOrigins` (er staat
   een uitgecommentarieerd voorbeeld klaar) en herstart `npm run dev`.
2. **Tijdelijke publieke URL** via een tunnel-tool:
   ```bash
   npx ngrok http 3000
   # of
   npx cloudflared tunnel --url http://localhost:3000
   ```
   Beide geven een tijdelijke publieke `https://...`-URL die naar je lokale server wijst.
   Handig zodra testers niet op hetzelfde netwerk zitten. Sluit de tunnel af zodra je klaar
   bent met testen. De gebruikelijke ngrok/cloudflared-domeinen staan al in
   `allowedDevOrigins`, dus dit werkt zonder extra configuratie.

Pushmeldingen (Web Push) werken alleen over `https://` of `localhost` — via een ngrok/
cloudflared-tunnel (die `https` geeft) werken ze dus ook voor externe testers.

## Bekende vereenvoudigingen in deze beta

Een paar plekken waar de brondata niet 1-op-1 aansloot op wat de bouwprompt beschreef, en
waar bewust een pragmatische invulling is gekozen (zie code-comments in
`prisma/seed.ts` en `src/lib/challenges.ts` voor details):

- **Rainbow Week**: de CSV bevat geen kleurgroep per product, dus deze challenge telt in
  plaats daarvan 6 verschillende subcategorieën in één week.
- **Kids vs Ouders**: er is geen rol/leeftijd-veld per groepslid, dus deze challenge gebruikt
  dezelfde "groep scoort samen 15 punten"-logica als Familie Fusion, met een eigen naam en
  badge.
- **A-Z Challenge**: "de hele alfabet" zou weken duren; de challenge is ingevuld als 15
  verschillende beginletters binnen een maand.
- **Boerenmarkt Challenge**: "niet-standaard supermarktproducten" is ingevuld als 3 producten
  met tier `zeldzaam`.

## Voordat echte testers meedoen

De voordelen-teksten en microbioom-tips in de CSV zijn al voorzichtig en associatief
geformuleerd (geen medische claims), maar zijn **niet** door een diëtist of
voedingsdeskundige gecontroleerd. Doe dat voordat je deze app aan een echte testgroep geeft —
zie ook de minimale privacyverklaring op `/privacy`.

## Project-structuur (kort)

```
prisma/schema.prisma       Datamodel (users, products, logs, groups, challenges, badges, ...)
prisma/seed.ts             Importeert het CSV-bestand + seedt challenges/badges
src/lib/                   Kernlogica: punten, seizoen, streak, challenge-voortgang, etc.
src/app/(app)/             De 4 hoofdschermen achter de tabbar (Loggen, Dashboard, Groep, Ontdekken)
src/app/api/                REST-achtige route handlers die de schermen van data voorzien
src/instrumentation.ts      Start de achtergrond-scheduler voor pushmeldingen
```
