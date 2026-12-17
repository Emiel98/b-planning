# Checklist eigenaar – alleen wat jij zelf moet doen

Alles wat zonder jou kon, is gedaan en staat op staging (zie [EINDCONTROLE-P7.md](EINDCONTROLE-P7.md)).

Wat hieronder staat kan alleen jij doen, omdat het vraagt om:

- een fysiek toestel;
- echte bedrijfsgegevens;
- jouw toegang tot Cloudflare of GitHub;
- een besluit of toestemming.

Voor de exacte stappen per proef: [ACCEPTATIEHANDLEIDING.md](ACCEPTATIEHANDLEIDING.md).

## 1. Acceptatie op de testsite

- [ ] Voorbereiding 0.1–0.3: inloggen, fictieve gegevens aanvullen, drie testaccounts maken
- [ ] **N4** De 7 handboeken nalezen en publiceren (Documentencentrum › Handboeken beheren)
- [ ] **T1–T3** Testsite, afscherming, D1-verbruik en systeemcontroles
- [ ] **D1** Activeren en vergrendelen, op Android en iPhone
- [ ] **D2** Passkey of biometrie op beide toestellen; optioneel tweestapsverificatie
- [ ] **D3** Pushmeldingen inschakelen en een testmelding sturen (staging: simulatie)
- [ ] **D5, D6** Twee toestellen tegelijk; rotatie, toetsenbord en datumvelden
- [ ] **E2** Vier afdrukken op papier
- [ ] **P1–P4** Planning: leidinggevende vervanging, gedeeltelijke beschikbaarheid, "liever niet", prognose
- [ ] **R1** Echte procesgegevens invullen (autoclaaf, bigbag, mengtank, jackering, personeelsuren)
- [ ] **R2** Een bekende order narekenen en vergelijken met de praktijk
- [ ] **R3** Storing melden en opheffen
- [ ] **N1–N3, N5–N8** Dashboard, instellingen, licht/donker, accountpagina met uitzondering, supervisor-dashboard tijdens een dienst, systeemstatus en herstelproef, toetsenbord
- [ ] **H1** Herstel van een R2-archief in een aparte testdatabase, daarna de herstelproef registreren
- [ ] Per proef **Resultaat vastleggen** in het Testcentrum en daarna **Testrapport als PDF** bewaren

## 2. Alleen jij kunt dit klaarzetten

- [ ] **Test-APK voor Android (D4).** Laat een apart ondertekende APK bouwen die naar de testsite wijst. De release-APK wijst naar productie. Voer daarna D4 uit.
- [ ] **Branch-opschoning (P7.12).** Ga naar GitHub › Actions › *Branch-opschoning* › **Run workflow**. Laat het vakje *Echt verwijderen* eerst uit: dat is een droogloop die niets verwijdert. Beoordeel de lijst in de samenvatting. Start daarna opnieuw met *Echt verwijderen* aangevinkt. De workflow raakt alleen volledig in staging opgenomen branches uit `docs/opschoning/branches-verwijderd-2026-12-16.md`. main, staging, release/*, backup/* en android-* worden nooit geraakt.

## 3. Besluiten

- [ ] **Cloudflare-gegevens in het beheerdersdashboard (optioneel).** Maak een Cloudflare-token met **alleen leesrechten** (Workers en D1, lezen) en zet het als secret `CF_STATUS_TOKEN` op de testsite. Zonder token toont het dashboard *Niet gekoppeld*.
- [ ] **Onafhankelijke back-up buiten Cloudflare (TS-07).** Wil je een kopie bij een andere aanbieder? Dat vraagt een nieuwe externe dienst, en daarvoor is jouw keuze nodig.
- [ ] **Procesbeheer en de oude productieplanning (TS-11).** Na R2: mag de oude productieplanning worden uitgefaseerd, of moeten beide blijven?
- [ ] **Native Android-push via Firebase (optioneel).** Niet nodig: webmeldingen via de app werken zonder Firebase. Alleen als je toch Firebase wilt, is een Firebase-project nodig. Dat maak ik niet zonder jouw toestemming aan.

## 4. Na geslaagde acceptatie: toestemming voor productie

- [ ] Geef uitdrukkelijk toestemming voor de publicatie volgens [PRODUCTIEVOORBEREIDING.md](PRODUCTIEVOORBEREIDING.md) §4. Dat plan omvat:
  - herstelpunt maken;
  - PR naar `main` met de productieconfiguratie;
  - jouw beoordeling;
  - publicatie;
  - migraties via Systeemstatus;
  - controle achteraf.
- [ ] Kies een onderhoudsmoment buiten een dienstwissel.
- [ ] Na publicatie: **E1** (automatische rapportage per mail) en de echte ontvangst van pushmeldingen (D3, D4) op productie.
- [ ] Na een volle werkdag: het D1-verbruik in Cloudflare vergelijken met [PRESTATIES.md](PRESTATIES.md).
