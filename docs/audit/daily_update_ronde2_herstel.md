# Daily-update legendary ronde 2

- Bijgewerkt bereik: 16 december 2026 t/m 14 januari 2027 (30 Dailies).
- Back-up vóór de update: `C:\Users\Gebruiker\Netto\.private\daily_backup_ronde2_herstel_20261212T142241.json` (30 puzzelrijen; 0 bestaande detailrijen gekoppeld aan de 90 huidige vragen).
- Resultaat in productie: 30 puzzelrijen bijgewerkt en 90 detailrijen toegevoegd.
- Controle: alle datums en rij-ID's behouden; status en editie behouden; 90 van 90 detailkoppelingen aanwezig; 30 van 30 RPC-joins bevatten drie details; geen afwijkende vragen, antwoorden, operators, details of sommen.
- Foto's: voor alle 30 puzzels zijn de fotokolommen leeg.
- Geen spelersgegevens, scores of puzzels op of vóór 12 december 2026 gewijzigd. Geen schema-, RLS- of grantwijzigingen.
- Tests: `node tests/daily-reliability.cjs` en `node tests/daily-server.cjs` geslaagd.
