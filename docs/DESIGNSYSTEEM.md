# Designsysteem Ploeg B Planning (P7.11)

## Uitgangspunten
- Eén huisstijl: donkergroen (`#143d40`) als navigatie, teal (`#16756b`) als accent, rustige lichte vlakken.
- **Ontwerptokens** (`theme.js`, `THEME_BASE_CSS`): `--pb-surface`, `--pb-surface-2`, `--pb-text`, `--pb-text-muted`, `--pb-border`, `--pb-accent`, `--pb-danger`, `--pb-warning`, `--pb-success`, `--pb-focus`, radii `--pb-radius-s/m/l`, afstanden `--pb-space-1…5`. Nieuwe schermen gebruiken deze variabelen; bestaande `--ink`, `--teal`, `--line`, `--muted`, `--bg` blijven geldig en zijn per thema gedefinieerd.
- Componenten (bestaande klassen): `.btn` (+ `secondary`, `quiet`, `small`), `.card`, `.cardhead`, `.stat`, `.tag` (+ `warn`, `red`), `.chip`, tabellen in `.tablewrap`, formulieren met `label` > `input/select/textarea`, beheerschermen `.pb-set-*` en `.pb-dash-*`.

## Licht, donker of systeem
- Keuze per apparaat via **accountmenu rechtsboven → Weergave op dit apparaat** (Licht, Donker, Systeem). Opgeslagen in `localStorage` (`pb_theme`); standaard *Systeem* (volgt de instelling van telefoon/computer). Het is een apparaatinstelling en verandert niets voor andere medewerkers.
- Het thema wordt vóór het tekenen gezet (`THEME_HEAD_SCRIPT` in `<head>`), dus geen witte flits.
- De donkere stijl wordt **automatisch afgeleid** van alle stylesheets van de app (`scripts/build-theme.mjs` → `theme-dark.generated.js`): iedere kleurdeclaratie krijgt een donkere tegenhanger met dezelfde tint. Daardoor gaan nieuwe schermen vanzelf mee. Na het wijzigen van CSS: `node scripts/build-theme.mjs` (een test faalt als dit vergeten is). Er wordt per verzoek niets doorgerekend.

## Toegankelijkheid (WCAG 2.2 AA)
- Contrastmeting in de browser: `PB_CHROMIUM=… node tests/qa-browser.mjs --theme` meet op 15 schermen × 2 breedtes × 2 thema's de contrastverhouding van iedere zichtbare tekst (norm 4,5:1, groot 3:1) en schrijft screenshots + `contrast.json`.
- Resultaat 16 dec 2026: van ±1.900 afwijkingen (vooral lichte grijstinten in de bestaande lichte stijl) naar **0–4 per scherm**. Wat resteert zijn uitsluitend decoratieve scheidingstekens (`/` in het kruimelpad, `-` in datumvelden, beide `aria-hidden`) en één toelichtende alinea; WCAG stelt geen contrasteis aan decoratieve inhoud.
- Zichtbare focus (`:focus-visible`), `prefers-reduced-motion` wordt gerespecteerd, formuliervelden hebben labels.

## Navigatie
- Inklapbare zijbalk (bestaand, knop naast het logo).
- **Menuzoekveld** bovenaan de zijbalk: filtert alle menuonderdelen (ook in ingeklapte groepen), Enter opent het eerste resultaat, Escape wist.

## Schermbreedtes in de controles
390 en 1440 px in iedere browsercontrole; de opdracht noemt ook 360/430/768/1024/1920 px – die worden meegenomen bij de definitieve screenshots voor de handboeken (P7.1).
