# 90:01 (früher Head Coach / Websoccer 2.0)

Browser-Fußballmanager für Freunde (statische Seite + Supabase-Datenbank).

## Aufbau
- `index.html` – Gerüst, lädt Stil und Skripte
- `css/app.css` – Oberfläche
- `sb.js` – Supabase-Anbindung (Login, Datenbank, Live-Updates)
- `js/core.js` – Daten, Spieler, Bewertungen, Aufstellungslogik
- `js/state.js` – globaler Zustand, Start (`init`), Spieltag-Auslöser
- `js/sim.js` – Spielsimulation, Spieltag, Saisonwechsel
- `js/ui.js` – Hauptansicht, Verein gründen, Kader, Angebote
- `js/match.js` – Zeitrechnung, Spielbericht, Hinweise
- `js/draft.js` – Snake-Draft
- `js/manager.js` – Manager-Bereich, Events, Saisonziele, Training
- `js/visual.js` – Icons, Wappen, Spielergesichter, Attribute
- `js/market.js` – Auktionen und Transfermarkt
- `js/finance.js` – Kredite, Kontoauszug, Gehaltsverhandlung, Stadion-Ausbauten, Merchandise, Scouting
- `js/trade.js` – Tausch/Leihe, Kapitän/Elfmeterschütze, Newsfeed und Saisonarchiv
- `js/cup.js` – Pokal (K.-o., 4 Runden, sonntags 18:00)
- `js/admin.js` – Admin-Tab (Liga pausieren, Verein freigeben, Geld korrigieren)
- `js/friendly.js` – Freundschaftsspiele (Einladung, eigene Freundschafts-Aufstellung `fr`, Simulation ohne Folgen)
- `js/push.js` – Mitteilungen aktivieren (Web Push, Abo wird in der Datenbank gespeichert)
- `js/stats.js` – Statistik und Chat
- `sw.js`, `manifest.json`, `icons/` – App-Installation (PWA) und Mitteilungen
- `tools/notify.js` – sendet Mitteilungen (Spieltag, Draft, Überboten, Zuschlag, Angebote)
- `tools/bot.js`, `.github/workflows/tick.yml` – Server-Takt: lässt alle 10 Minuten Spieltage, Auktionen und Draft laufen
- `supabase-setup.sql` – Tabellen und Rechte (einmalig in Supabase ausführen)
- `seed.json` – Startzustand der Liga (wird beim ersten Login eingespielt, wenn die Datenbank leer ist)

Die Skripte sind klassische Skripte und teilen sich den globalen Zustand; die Ladereihenfolge in `index.html` ist wichtig.
