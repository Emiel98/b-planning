# Ploeg B Planning voor Android — 1.3

Een installeerbare Android-app (Trusted Web Activity) voor de bestaande productieomgeving:
https://ploeg-b-planning.planningb.workers.dev/

De app gebruikt de actuele website, bestaande accounts en het bestaande webpushsysteem. Een internetverbinding en een actuele browser met TWA-ondersteuning (bijvoorbeeld Chrome) zijn nodig. Er worden geen accountcodes, personeelsgegevens of servergeheimen in de APK opgenomen.

## Identiteit en ondertekening

- Application ID: `nl.ploegb.planning.android`
- Versie: `1.3`, versionCode `4`; Android 6.0 en hoger, target SDK 35.
- Dit is een afzonderlijke release-identiteit; de eerdere `nl.ploegb.planning`-sleutel was niet beschikbaar en de `.test`-build gebruikt een andere sleutel.
- Gebruik bij alle volgende updates dezelfde privéondertekeningssleutel en een hogere versionCode.
- De privéondertekeningssleutel en het wachtwoord zijn afzonderlijk opgeslagen; ze horen nooit in Git of CI-artifacts.
- De publieke certificaatvingerafdruk staat in `release-certificate.json` en moet terugkomen in `/.well-known/assetlinks.json` op het productiedomein.

## Bouwen

Vereist: JDK 17, Android SDK 35, Gradle 8.9.

```sh
gradle -p android :app:assembleRelease :app:lintRelease --no-daemon
```

De GitHub-workflow `Android release APK` doet dezelfde controles. De output is bewust **niet ondertekend**. Onderteken die lokaal met Android Build Tools 35:

```sh
zipalign -P 16 -f -v 4 app-release-unsigned.apk app-aligned.apk
apksigner sign --ks /private/ploeg-b-android.jks --ks-key-alias ploeg-b-android \
  --ks-pass file:/private/keystore-password.txt \
  --out Ploeg-B-Planning-1.3.apk app-aligned.apk
apksigner verify --verbose --print-certs Ploeg-B-Planning-1.3.apk
```

## Gebruik en controle

Open de APK op Android en geef de download-app zo nodig toestemming om dit bestand te installeren. Open **Ploeg B Planning** en gebruik je bestaande account of apparaatkoppeling. Houd het app-icoon ingedrukt voor Mijn dienst, Rooster en Meldingen.

Meldingstoestemming en Android-instellingen bepalen of pushmeldingen en pop-ups zichtbaar zijn. De delegatieservice levert een eigen monochroom B-icoon. Zonder geldige domeinverificatie kan de browser een adresbalk tonen. De build en ondertekening worden gecontroleerd; installatie, inloggen, biometrie, PDF-downloads en pushmeldingen moeten ook op een fysiek Android-apparaat worden gecontroleerd.

## Native Android-push (1.3)

Configureer eerst een Firebase-project met Android package nl.ploegb.planning.android. Gebruik de openbare waarden uit google-services.json om lokaal android/app/src/main/res/values/firebase_local.xml te maken: google_app_id (mobilesdk_app_id), gcm_defaultSenderId (project_number), google_api_key (current_key) en project_id. Zonder deze configuratie is native push niet actief; de bestaande TWA blijft bruikbaar. De server heeft uitsluitend als Cloudflare Secrets PB_FCM_PROJECT_ID, PB_FCM_CLIENT_EMAIL en PB_FCM_PRIVATE_KEY nodig. Gebruik aparte Firebase-projecten voor test en productie. Geef het serviceaccount uitsluitend de vereiste FCM-verzendrechten. Neem nooit de serviceaccountsleutel op in de APK. 

Houd het app-icoon ingedrukt en open Meldingen om de native Android-instellingen te openen. Maak in de webapp onder Mijn meldingen een Android-koppelcode en plak deze in de native instellingen. De code vervalt na vijf minuten en is eenmalig. Verstuur een Android-testmelding in de webapp. Gebruik per gekoppeld apparaat bij voorkeur slechts één transport om dubbele meldingen te vermijden. Controleer koppelen, vernieuwen, intrekken, ontvangst met gesloten app, Android-permissies en ontvangstbewijzen op een fysiek toestel. De APK moet met de bestaande 1.2-release-identiteit worden ondertekend.
