# Technisch beheer en beveiliging — Ploeg B Planning

## Releaseprocedure
- Privérepository; ontwikkeling in staging, productie uitsluitend main. Behoud de afzonderlijke Wrangler-configuraties en productie-Android-bestanden. Nooit staging integraal over main kopiëren.
- Cloudflare build voert `node scripts/release-check.mjs` uit vóór deployment. Deploycommando: `npx --yes wrangler@4.171.0 deploy` (vastgezette, eerder gebruikte versie; gecontroleerde upgrades uitvoeren in staging).
- Controleer de exacte commit in GitHub Actions en Cloudflare Builds. Een mislukte of ontbrekende controle is geen geslaagde release.
- Beide Workers houden hun eigen D1 en R2; geen productiegegevens of echte verzendsecrets in staging.
- Versie-URL's zijn uitgeschakeld; de vaste Worker-URL's blijven beschikbaar. Operationele logs aan, automatische requestlogs en traces uit; querystrings redigeren. Log nooit persoonsgegevens, pincodes, tokens of volledige foutmeldingen met invoer.

## Back-ups en herstel
- D1 bewaart de laatste 14 herstelpunten (aantal, geen gegarandeerde 14 dagen). R2-kopieën zijn afzonderlijk opgeslagen en worden teruggelezen en op integriteit gecontroleerd.
- R2 heeft momenteel geen automatische verwijdertermijn voor complete back-ups. Verwijder geen herstelpunten voordat de eigenaar een bewaartermijn en herstelvereisten heeft vastgesteld; controleer periodiek gebruik en ouderdom.
- Voorstel ter goedkeuring: dagelijkse kopieën 30 dagen, maandelijkse kopieën 12 maanden, uitsluitend indien passend bij de bewaarplichten en privacyregels van de ploeg. Geen automatische verwijdering zonder expliciete goedkeuring.
- Bewaar periodiek een versleutelde kopie buiten Cloudflare in een door de organisatie goedgekeurde opslag; beperk toegang, leg beheer en vernietiging vast. Test herstel uitsluitend op geïsoleerde data, nooit op de live database. Een code-rollback herstelt geen D1/R2-data.
- Controleer maandelijks herstelbaarheid en na relevante schemawijzigingen.

## Account- en tokenbeveiliging (eigenaar)
- Schakel MFA/passkeys in voor GitHub en Cloudflare, bewaar herstelcodes veilig buiten het account.
- Beperk tokens tot het noodzakelijke project en de benodigde rechten, stel passende vervaldata in, vervang mogelijk blootgestelde sleutels en trek oude tokens pas in nadat de vervanging is getest.
- Gebruik beschermde branches zodra het GitHub-abonnement dit ondersteunt: PR verplicht, vereiste checks, geen force-push of verwijderen, ook voor beheerders waar passend. Voor deze private repository ontbreekt de ondersteuning momenteel; maak de repository niet openbaar als alternatief.
