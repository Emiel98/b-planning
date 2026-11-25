# Ploeg B Android

Android Trusted Web Activity voor de bestaande Cloudflare-webapp. Online verbinding en een geschikte actuele browser (bijvoorbeeld Chrome) zijn vereist. Websitegegevens en accounts blijven op de bestaande server. De app bevat geen personeelsgegevens of toegangscodes.

Bouwen: Java 17 of 21, Android SDK 35, Gradle 8.9. Stel sdk.dir in local.properties in. Kopieer de afzonderlijk bewaarde ploeg-b.jks en signing.properties naar de projectmap. Voer gradle assembleRelease uit.

De ondertekeningssleutel moet voor elke volgende versie dezelfde blijven. Verhoog versionCode bij updates. Deel de sleutel en het bijbehorende wachtwoord niet. De website moet de bijbehorende openbare certificaatvingerafdruk aanbieden op /.well-known/assetlinks.json.

Pushmeldingen gebruiken het bestaande webpushsysteem. Toestemming, browserondersteuning en Android-achtergrondinstellingen blijven bepalend. Deze build is niet op een fysiek Android-apparaat getest.
