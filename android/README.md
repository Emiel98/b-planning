# Ploeg B Planning voor Android — 1.4

Een installeerbare Android-app (Trusted Web Activity) voor de bestaande productieomgeving:
https://ploeg-b-planning.planningb.workers.dev/

De app gebruikt de actuele website, bestaande accounts en het bestaande webpushsysteem. Een internetverbinding en een actuele browser met TWA-ondersteuning (bijvoorbeeld Chrome) zijn nodig. Er worden geen accountcodes, personeelsgegevens of servergeheimen in de APK opgenomen.

## Identiteit en ondertekening

- Application ID: `nl.ploegb.planning.android`
- Versie: `1.4`, versionCode `5`; Android 6.0 en hoger, target SDK 35. (versionCode 4 is gebruikt door de niet-uitgebrachte branch `android-release-1.3`.)
- Vanaf 1.4 (20-12-2026) wordt met een nieuwe sleutel ondertekend; de sleutel van 1.2 was niet meer beschikbaar. Een 1.2-installatie moet daarom eenmalig worden verwijderd voordat 1.4 geïnstalleerd kan worden.
- GitHub Actions ondertekent de APK wanneer de geheimen `ANDROID_KEYSTORE_BASE64` en `ANDROID_KEYSTORE_PASSWORD` zijn ingesteld (Settings › Secrets and variables › Actions). Het artefact heet dan `…-ondertekend`.
- Gebruik bij alle volgende updates dezelfde privéondertekeningssleutel en een hogere versionCode.
- De privéondertekeningssleutel en het wachtwoord zijn afzonderlijk opgeslagen; ze horen nooit in Git of CI-artifacts.
- De publieke certificaatvingerafdruk staat in `release-certificate.json` en moet terugkomen in `/.well-known/assetlinks.json` op het productiedomein.

## Bouwen en ondertekenen in Android Studio (aanbevolen)

1. `git fetch && git checkout android-release-1.4` in de map `b-planning`.
2. Android Studio › **Open** › kies de map `b-planning/android`. Laat Gradle synchroniseren; ontbrekende Android SDK-onderdelen worden zo nodig aangeboden.
3. **Build › Generate Signed App Bundle or APK › APK**. Kies de bestaande sleutel `ploeg-b-android.jks`, alias `ploeg-b-android`, en vul de wachtwoorden in. Kies **release** en **Create**.
4. De ondertekende APK staat in `android/app/release/app-release.apk`. Zet die op de telefoon en installeer hem over de bestaande app heen.

Bestanden `*.jks` worden door `.gitignore` nooit meegenomen in Git.

## Bouwen

Vereist: JDK 17, Android SDK 35, Gradle 8.9.

```sh
cd android && ./gradlew :app:assembleRelease :app:lintRelease --no-daemon   # Gradle 8.9 via de wrapper
```

De GitHub-workflow `Android release APK` doet dezelfde controles. De output is bewust **niet ondertekend**. Onderteken die lokaal met Android Build Tools 35:

```sh
zipalign -P 16 -f -v 4 app-release-unsigned.apk app-aligned.apk
apksigner sign --ks /private/ploeg-b-android.jks --ks-key-alias ploeg-b-android \
  --ks-pass file:/private/keystore-password.txt \
  --out Ploeg-B-Planning-1.4.apk app-aligned.apk
apksigner verify --verbose --print-certs Ploeg-B-Planning-1.4.apk
```

## Logo en opstartscherm (1.4)

Alle iconen komen uit het webicoon van de app (`icon-source/app-icon-maskable-512.png`, gelijk aan `/app-icon-maskable-512.png` op productie): achtergrond `#143D40`, letter `#DBEEC2`, stip `#68A58C`. Opnieuw maken: `python3 android/tools/make-icons.py` (Pillow).

- Adaptief icoon (Android 8+), met monochroom icoon voor themaiconen (Android 13+); het stipje valt binnen elk masker.
- Klassiek en rond icoon voor Android 6 en 7.
- Meldingsicoon: witte B; snelkoppelingen: het volledige logo.
- Opstartscherm: logo op `#143D40` tot de webapp geladen is.

## Gebruik en controle

Open de APK op Android en geef de download-app zo nodig toestemming om dit bestand te installeren. Open **Ploeg B Planning** en gebruik je bestaande account of apparaatkoppeling. Houd het app-icoon ingedrukt voor Mijn dienst, Rooster en Meldingen.

Meldingstoestemming en Android-instellingen bepalen of pushmeldingen en pop-ups zichtbaar zijn. De delegatieservice levert een eigen monochroom B-icoon. Zonder geldige domeinverificatie kan de browser een adresbalk tonen. De build en ondertekening worden gecontroleerd; installatie, inloggen, biometrie, PDF-downloads en pushmeldingen moeten ook op een fysiek Android-apparaat worden gecontroleerd.
