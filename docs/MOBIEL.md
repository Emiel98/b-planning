# Mobiele applicatie en apparaten (P7.6)

Stand: 17-12-2026, staging. Elk punt heeft één van vier soorten bewijs. Die worden niet door elkaar gebruikt:

- **A. Automatische test**: Node-tests met de echte Worker en een lokale D1.
- **E. Browseremulatie**: Chromium met een mobiele viewport, aanraking en `is_mobile`. Dit is géén echt toestel.
- **S. Gesimuleerd**: meldingen gaan naar het simulatieboek van het Testcentrum. Er is geen echte aflevering.
- **P. Praktijktest op een fysiek toestel**: door de eigenaar uit te voeren. Zie PRAKTIJKTESTEN.md en het Testcentrum (D1–D4). **Nog geen enkele is uitgevoerd**; er is in deze omgeving geen fysiek toestel.

| Onderdeel | Bewijs | Status |
|---|---|---|
| Apparaatkoppeling, activeren, inloggen, pincodes | A: api-integration, login-rate-limit, operator-deletion, account-detail | Getest (A) · P open |
| Vergrendeling en automatische vergrendeling | A: security-runtime (5 minuten, polling verlengt niet), sync-idle | Getest (A) · P open |
| Biometrie / passkeys | A: passkey-guard (apparaat, eigen sessie, pincode, eenmalige uitdaging, blokkering). De WebAuthn-ceremonie zelf vraagt een toestel | Getest (A) · **P vereist** |
| Afmelden, intrekken van apparaten | A: operator-deletion, security-runtime; de accountpagina toont gekoppelde apparaten | Getest (A) |
| Pushmeldingen in de browser / PWA | A: web-push-browser; S: Testcentrum → Berichten simuleren | Getest (A/S) · **P vereist** |
| Android-APK | De Android-app (`android/`) is een Trusted Web Activity met notificatiedelegatie: `NotificationService` extends `DelegationService`, met de permissie POST_NOTIFICATIONS. A: android-association (staging delegeert nooit naar de productie-app) | Getest (A) · **P vereist** na de productiepublicatie (staging heeft bewust geen pushsleutels) |
| Mobiele navigatie, datumvelden, keuzelijsten, pop-ups, horizontaal scrollen | E: UI-audit op 360/390/430 px (0 overloop, 0 te kleine aanraakgebieden), mobile-navigation, secondary-mobile-navigation, date-fields-segmented, task-picker-touch; dialogs passen binnen `100dvh` minus de veilige ruimte | Getest (A/E) |
| Schermrotatie, veilige schermruimte | E: breedtes 768/1024 (tablet). CSS: `env(safe-area-inset-*)` boven, onder en (liggend) links/rechts; `viewport-fit=cover` | Getest (E) · P open (iPhone liggend) |
| iPhone / iPad (PWA) | A: ios-pwa, ios-bundle-runtime | Getest (A) · P open |
| Service worker, cache, updates | De service worker cachet bewust geen privégegevens en ruimt oude caches op bij activeren. `/sw.js` gaat met `no-cache`. De applicatie controleert de versie bij het pollen. A: smoke, mobile-menu-refresh | Getest (A) |
| Scheiding staging/productie | A: staging-isolation, production-bundle, android-association | Getest (A) |

## Veilige oplossing voor Android-pushmeldingen (zonder eigen Firebase-project)

De aanbevolen route bestaat al en vraagt **geen nieuw extern project of betaalde dienst**:

1. **Web Push (VAPID) via de Trusted Web Activity.** De APK opent de app als TWA. Webmeldingen van de site worden via notificatiedelegatie als meldingen van de Ploeg B-app getoond, met eigen icoon en hoge prioriteit. De server gebruikt de bestaande VAPID-sleutels (`/api/push/*`). Chrome op het toestel regelt het transport; daarvoor is geen eigen Firebase-account van Ploeg B nodig.
2. **Native FCM (`native-push.js`)** blijft uitgeschakeld. Het werkt alleen met `PB_FCM_PROJECT_ID`, `PB_FCM_CLIENT_EMAIL` en `PB_FCM_PRIVATE_KEY`, en dat vraagt een Firebase-project. Dat project wordt alleen met toestemming van de eigenaar aangemaakt.
3. UnifiedPush of ntfy is mogelijk, maar vraagt een externe dienst of eigen server. Ook dat alleen met toestemming.

Wat de eigenaar nog moet doen (praktijktest P):

- Na de productiepublicatie, met de gewone Android-app (die opent productie): meldingen toestaan, een testmelding sturen via Meldingen → Pushmeldingen, en de ontvangst bevestigen met de app open, op de achtergrond en afgesloten.
- De testsite heeft bewust geen pushsleutels, zodat staging nooit echte meldingen verstuurt. Een test-APK naar de testsite kan daarom geen push ontvangen. Push testen op staging zou eigen VAPID-sleutels voor staging vragen; dat is een keuze van de eigenaar en niet nodig.
