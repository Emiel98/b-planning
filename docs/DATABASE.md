# Databasestructuur (D1)

> Automatisch gegenereerd door `node scripts/schema-manifest.mjs` uit de broncode (alle `CREATE TABLE/INDEX/TRIGGER IF NOT EXISTS` en `ALTER TABLE … ADD COLUMN`). Niet handmatig wijzigen. De test `tests/schema-manifest.test.mjs` faalt als dit document niet actueel is.

Het schema wordt bij het opstarten aangevuld (idempotent). Welke tabellen of kolommen in een database nog ontbreken, staat in **Systeemstatus → Databaseschema** en in het beheerdersdashboard (onderhoud). Zie [MIGRATIES.md](MIGRATIES.md).

Totaal: **77 tabellen**, 23 indexen, 8 triggers. Gevoeligheid is een indicatie voor toegang en export; geheimen staan nooit leesbaar opgeslagen.

| Tabel | Functie | Gevoelige gegevens | Bron |
|---|---|---|---|
| [`active_sessions`](#active_sessions) | Actieve sessies | Sessiegegevens (gehasht) | `worker.js` |
| [`auth_activation_attempts`](#auth_activation_attempts) | Mislukte activaties (rate limiting) | IP-afgeleide sleutel | `worker.js` |
| [`auth_attempts`](#auth_attempts) | Mislukte inlogpogingen per bron (rate limiting) | IP-afgeleide sleutel | `worker.js` |
| [`pb_admin_activity`](#pb_admin_activity) | Activiteit hoofdbeheerder | Gebruikersacties | `worker.js` |
| [`pb_admin_alert_state`](#pb_admin_alert_state) | Behandelstatus dashboardmeldingen | — | `admin-dashboard.js` |
| [`pb_backup_values`](#pb_backup_values) | Inhoud herstelpunten | Persoonsgegevens (kopie) | `worker.js` |
| [`pb_backups`](#pb_backups) | Herstelpunten (index) | — | `worker.js` |
| [`pb_change_log`](#pb_change_log) | Centraal wijzigingslogboek | Gebruikersacties | `worker.js` |
| [`pb_custom_sends`](#pb_custom_sends) | Handmatige verzendingen | Persoonsgegevens | `worker.js` |
| [`pb_device_codes`](#pb_device_codes) | Apparaatkoppelcodes (gehasht) | Toegangscodes (gehasht) | `worker.js` |
| [`pb_device_metadata`](#pb_device_metadata) | Naam en type van apparaten | Apparaatgegevens | `worker.js` |
| [`pb_devices`](#pb_devices) | Gekoppelde apparaten | Apparaatgegevens | `worker.js` |
| [`pb_document_reads`](#pb_document_reads) | Leesbevestigingen | Persoonsgegevens | `document-centre.js` |
| [`pb_document_versions`](#pb_document_versions) | Documentversies (R2-sleutels) | — | `document-centre.js` |
| [`pb_documents`](#pb_documents) | Documentencentrum: documenten | — | `document-centre.js` |
| [`pb_duty_config`](#pb_duty_config) | Dienstchecklist: instellingen | — | `worker.js` |
| [`pb_duty_reminders`](#pb_duty_reminders) | Verstuurde herinneringen | — | `worker.js` |
| [`pb_duty_removed`](#pb_duty_removed) | Verwijderde checklisttaken | — | `worker.js` |
| [`pb_duty_rules`](#pb_duty_rules) | Dienstchecklist: regels | — | `worker.js` |
| [`pb_duty_tasks`](#pb_duty_tasks) | Dienstchecklist: taken per dienst | Persoonsgegevens | `worker.js` |
| [`pb_external_overtime`](#pb_external_overtime) | Extern overwerk | Persoonsgegevens | `worker.js` |
| [`pb_external_status`](#pb_external_status) | Cache GitHub/Cloudflare-status (10 min) | — | `external-status.js` |
| [`pb_forecast_history`](#pb_forecast_history) | Personeelsprognoses (laatste 20) | Persoonsgegevens | `worker.js` |
| [`pb_forecast_snapshot`](#pb_forecast_snapshot) | Prognosemomentopname | Persoonsgegevens | `worker.js` |
| [`pb_handbook_history`](#pb_handbook_history) | Publicatiegeschiedenis van handboeken met gewijzigde hoofdstukken | Namen | `handbooks.js` |
| [`pb_handbooks`](#pb_handbooks) | Gepubliceerde handboekversie per handboek (koppeling met het documentencentrum) | — | `handbooks.js` |
| [`pb_messages`](#pb_messages) | Berichten aan medewerkers | Persoonsgegevens | `worker.js` |
| [`pb_mfa`](#pb_mfa) | Tweestapsverificatie hoofdbeheerder | Geheim (versleuteld) | `worker.js` |
| [`pb_mfa_challenges`](#pb_mfa_challenges) | Tijdelijke 2FA-uitdagingen | Tijdelijk | `worker.js` |
| [`pb_mfa_recovery`](#pb_mfa_recovery) | 2FA-herstelcodes (gehasht) | Toegangscodes (gehasht) | `worker.js` |
| [`pb_mfa_setup`](#pb_mfa_setup) | Tijdelijke 2FA-instelling | Geheim (tijdelijk) | `worker.js` |
| [`pb_migrations`](#pb_migrations) | Uitgevoerde genummerde databasemigraties (zie MIGRATIES.md) | — | `migrations.js` |
| [`pb_mobile_navigation`](#pb_mobile_navigation) | Persoonlijke mobiele snelkoppelingen | — | `worker.js` |
| [`pb_native_push`](#pb_native_push) | Android-pushkoppeling | Apparaatgegevens | `native-push.js` |
| [`pb_passkey_challenges`](#pb_passkey_challenges) | Tijdelijke passkey-uitdagingen | Tijdelijk | `worker.js` |
| [`pb_passkeys`](#pb_passkeys) | Passkeys/biometrie | Publieke sleutels | `worker.js` |
| [`pb_push_deliveries`](#pb_push_deliveries) | Afleverstatus pushmeldingen | Apparaatgegevens | `worker.js` |
| [`pb_push_subscriptions`](#pb_push_subscriptions) | Webpush-abonnementen | Apparaatgegevens | `worker.js` |
| [`pb_push_test_throttle`](#pb_push_test_throttle) | Begrenzing testmeldingen | — | `worker.js` |
| [`pb_report_alerts`](#pb_report_alerts) | Rapportageproblemen | — | `worker.js` |
| [`pb_report_jobs`](#pb_report_jobs) | Status rapportagetaken | — | `worker.js` |
| [`pb_report_mail`](#pb_report_mail) | Instellingen automatische rapportages | E-mailadressen | `worker.js` |
| [`pb_report_revalidation`](#pb_report_revalidation) | Hercontrole geblokkeerde rapportages | — | `worker.js` |
| [`pb_restore_runs`](#pb_restore_runs) | Uitgevoerde herstelproeven | — | `recovery.js` |
| [`pb_right_exceptions`](#pb_right_exceptions) | Persoonlijke rechtenuitzonderingen | Bevoegdheden | `worker.js` |
| [`pb_right_expiry_log`](#pb_right_expiry_log) | Verlopen uitzonderingen | Bevoegdheden | `worker.js` |
| [`pb_right_history`](#pb_right_history) | Geschiedenis rechtenwijzigingen | Bevoegdheden, namen | `worker.js` |
| [`pb_rights_revision`](#pb_rights_revision) | Revisieteller rechten (cache) | — | `worker.js` |
| [`pb_role_meta`](#pb_role_meta) | Metadata rollen | — | `worker.js` |
| [`pb_role_rights`](#pb_role_rights) | Standaardrechten per rol | — | `worker.js` |
| [`pb_security_events`](#pb_security_events) | Beveiligingslogboek | Gebruikersacties | `worker.js` |
| [`pb_security_incidents`](#pb_security_incidents) | Beveiligingsincidenten | Gebruikersacties | `worker.js` |
| [`pb_security_settings`](#pb_security_settings) | Beveiligingsinstellingen (vergrendelingstijd) | — | `worker.js` |
| [`pb_session_devices`](#pb_session_devices) | Koppeling sessie ↔ apparaat | Sessiegegevens | `worker.js` |
| [`pb_setting_history`](#pb_setting_history) | Geschiedenis per instelling | Namen | `app-settings.js` |
| [`pb_shift_draft_archive`](#pb_shift_draft_archive) | Archief conceptregistraties | Persoonsgegevens | `worker.js` |
| [`pb_shift_drafts`](#pb_shift_drafts) | Conceptregistraties | Persoonsgegevens | `worker.js` |
| [`pb_shift_history`](#pb_shift_history) | Geschiedenis per dienst | Persoonsgegevens | `worker.js` |
| [`pb_shift_locks`](#pb_shift_locks) | Afgesloten diensten (beschermd door triggers) | — | `worker.js` |
| [`pb_sync_floor`](#pb_sync_floor) | Deltasynchronisatie: ondergrens | — | `worker.js` |
| [`pb_sync_log`](#pb_sync_log) | Deltasynchronisatie: wijzigingslog (triggers) | — | `worker.js` |
| [`pb_sync_revision`](#pb_sync_revision) | Synchronisatierevisie | — | `worker.js` |
| [`pb_system_checks`](#pb_system_checks) | Systeemcontroles | — | `system-status.js` |
| [`pb_system_errors`](#pb_system_errors) | Technisch foutenlogboek (ontdubbeld) | — | `system-status.js` |
| [`pb_system_leases`](#pb_system_leases) | Vergrendeling achtergrondtaken | — | `system-status.js` |
| [`pb_system_samples`](#pb_system_samples) | Meetwaarden systeemcontroles | — | `system-status.js` |
| [`pb_temporary_functions`](#pb_temporary_functions) | Tijdelijke functies | Bevoegdheden | `worker.js` |
| [`pb_test_events`](#pb_test_events) | Testcentrum: simulatieboek (alleen staging) | Fictief | `staging-worker.js` |
| [`pb_test_meta`](#pb_test_meta) | Testcentrum: metadata (alleen staging) | Fictief | `staging-worker.js` |
| [`pb_test_results`](#pb_test_results) | Testcentrum: praktijkresultaten (alleen staging) | Namen testers | `test-centre.js` |
| [`pb_test_runs`](#pb_test_runs) | Testcentrum: automatische runs (alleen staging) | — | `test-centre.js` |
| [`pb_test_sets`](#pb_test_sets) | Testcentrum: laatste testset (alleen staging) | — | `test-centre.js` |
| [`pb_ui_preferences`](#pb_ui_preferences) | UI-voorkeuren (menu, dashboardindeling) | — | `worker.js` |
| [`planner_data`](#planner_data) | Planner-sleutels (medewerkers, werkzaamheden, kwalificaties, instellingen, diensten session/…, procesbeheer) | Persoonsgegevens (namen, inzet, afwezigheid) | `worker.js` |
| [`session_roles`](#session_roles) | Rol per sessie (historisch) | Sessiegegevens | `worker.js` |
| [`session_users`](#session_users) | Gebruiker per sessie (historisch) | Sessiegegevens | `worker.js` |
| [`user_accounts`](#user_accounts) | Medewerkersaccounts | Persoonsgegevens; pincode alleen als hash | `worker.js` |

## Tabellen

### active_sessions

Actieve sessies. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `nonce` | TEXT PRIMARY KEY |
| `expires` | INTEGER NOT NULL |

### auth_activation_attempts

Mislukte activaties (rate limiting). Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `ip` | TEXT PRIMARY KEY |
| `count` | INTEGER NOT NULL |
| `since` | INTEGER NOT NULL |

### auth_attempts

Mislukte inlogpogingen per bron (rate limiting). Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `ip` | TEXT PRIMARY KEY |
| `count` | INTEGER NOT NULL |
| `since` | INTEGER NOT NULL |

### pb_admin_activity

Activiteit hoofdbeheerder. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `nonce` | TEXT PRIMARY KEY |
| `last_seen` | INTEGER NOT NULL |

### pb_admin_alert_state

Behandelstatus dashboardmeldingen. Gedefinieerd in `admin-dashboard.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `status` | TEXT NOT NULL |
| `updated` | INTEGER NOT NULL |
| `actor` | TEXT NOT NULL |

### pb_backup_values

Inhoud herstelpunten. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT |
| `key` | TEXT |
| `value` | TEXT |
| `version` | INTEGER |

Beperkingen: `PRIMARY KEY(id,key)`

### pb_backups

Herstelpunten (index). Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `ts` | INTEGER |
| `origin` | TEXT |
| `external` | INTEGER DEFAULT 0 |

### pb_change_log

Centraal wijzigingslogboek. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | INTEGER PRIMARY KEY AUTOINCREMENT |
| `ts` | INTEGER |
| `actor` | TEXT |
| `verb` | TEXT |
| `target` | TEXT |

Indexen: `pb_change_log_recent` (ts DESC,id DESC)

### pb_custom_sends

Handmatige verzendingen. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `ts` | INTEGER NOT NULL |
| `actor` | TEXT NOT NULL |
| `title` | TEXT NOT NULL |
| `audience` | TEXT NOT NULL |
| `recipient_count` | INTEGER NOT NULL |
| `push_result` | TEXT (toegevoegd met ALTER TABLE) |

### pb_device_codes

Apparaatkoppelcodes (gehasht). Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `lookup` | TEXT PRIMARY KEY |
| `user_id` | TEXT NOT NULL |
| `salt` | TEXT NOT NULL |
| `hash` | TEXT NOT NULL |
| `expires_at` | INTEGER NOT NULL |

### pb_device_metadata

Naam en type van apparaten. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `device_id` | TEXT PRIMARY KEY |
| `custom_name` | TEXT |
| `device_name` | TEXT |
| `device_type` | TEXT |
| `os` | TEXT |
| `browser` | TEXT |
| `user_agent` | TEXT |
| `last_seen_at` | INTEGER |

Beperkingen: `FOREIGN KEY(device_id) REFERENCES pb_devices(id)`

### pb_devices

Gekoppelde apparaten. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `user_id` | TEXT NOT NULL |
| `token_hash` | TEXT NOT NULL |
| `created_at` | INTEGER NOT NULL |
| `revoked_at` | INTEGER |

### pb_document_reads

Leesbevestigingen. Gedefinieerd in `document-centre.js`.

| Kolom | Type en regels |
|---|---|
| `version_id` | TEXT NOT NULL |
| `user_id` | TEXT NOT NULL |
| `confirmed` | INTEGER NOT NULL |

Beperkingen: `PRIMARY KEY(version_id,user_id)`

### pb_document_versions

Documentversies (R2-sleutels). Gedefinieerd in `document-centre.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `document_id` | TEXT NOT NULL |
| `version` | INTEGER NOT NULL |
| `object_key` | TEXT NOT NULL UNIQUE |
| `filename` | TEXT NOT NULL |
| `mime` | TEXT NOT NULL |
| `size` | INTEGER NOT NULL |
| `created` | INTEGER NOT NULL |
| `actor` | TEXT NOT NULL |
| `note` | TEXT NOT NULL |

Beperkingen: `UNIQUE(document_id,version)`

Indexen: `pb_document_versions_doc` (document_id,version)

### pb_documents

Documentencentrum: documenten. Gedefinieerd in `document-centre.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `title` | TEXT NOT NULL |
| `category` | TEXT NOT NULL |
| `audience` | TEXT NOT NULL |
| `required` | INTEGER NOT NULL |
| `archived` | INTEGER NOT NULL DEFAULT 0 |
| `created` | INTEGER NOT NULL |
| `updated` | INTEGER NOT NULL |

### pb_duty_config

Dienstchecklist: instellingen. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | INTEGER PRIMARY KEY |
| `minutes` | INTEGER NOT NULL |

### pb_duty_reminders

Verstuurde herinneringen. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `shift_key` | TEXT NOT NULL |
| `user_id` | TEXT NOT NULL |
| `created_at` | INTEGER NOT NULL |

Beperkingen: `PRIMARY KEY(shift_key,user_id)`

### pb_duty_removed

Verwijderde checklisttaken. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `shift_key` | TEXT NOT NULL |
| `title` | TEXT NOT NULL |
| `actor` | TEXT NOT NULL |
| `removed_at` | INTEGER NOT NULL |

### pb_duty_rules

Dienstchecklist: regels. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `title` | TEXT NOT NULL |
| `person_id` | TEXT NOT NULL |
| `days` | TEXT NOT NULL |
| `shifts` | TEXT NOT NULL |
| `enabled` | INTEGER NOT NULL |
| `effective_at` | INTEGER NOT NULL |

### pb_duty_tasks

Dienstchecklist: taken per dienst. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `shift_key` | TEXT NOT NULL |
| `rule_id` | TEXT |
| `title` | TEXT NOT NULL |
| `person_id` | TEXT NOT NULL |
| `done` | INTEGER NOT NULL DEFAULT 0 |
| `done_by` | TEXT |
| `done_at` | INTEGER |

Indexen: `pb_duty_tasks_shift` (shift_key,done), `pb_open_duties` (shift_key)

### pb_external_overtime

Extern overwerk. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `person_id` | TEXT NOT NULL |
| `employee_name` | TEXT NOT NULL |
| `work_date` | TEXT NOT NULL |
| `other_team` | TEXT NOT NULL |
| `start_time` | TEXT NOT NULL |
| `end_time` | TEXT NOT NULL |
| `break_minutes` | INTEGER NOT NULL |
| `net_minutes` | INTEGER NOT NULL |
| `notes` | TEXT NOT NULL DEFAULT \'\' |
| `created_at` | INTEGER NOT NULL |
| `updated_at` | INTEGER NOT NULL |
| `created_by` | TEXT NOT NULL |

Indexen: `pb_external_overtime_date_idx` (work_date,employee_name), `pb_overtime_person_date` (person_id,work_date,start_time,end_time)

### pb_external_status

Cache GitHub/Cloudflare-status (10 min). Gedefinieerd in `external-status.js`.

| Kolom | Type en regels |
|---|---|
| `source` | TEXT PRIMARY KEY |
| `fetched` | INTEGER NOT NULL |
| `data` | TEXT |
| `error` | TEXT |

### pb_forecast_history

Personeelsprognoses (laatste 20). Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | INTEGER PRIMARY KEY AUTOINCREMENT |
| `payload` | TEXT NOT NULL |
| `generated_at` | INTEGER NOT NULL |
| `generated_by` | TEXT NOT NULL |
| `period` | TEXT NOT NULL |
| `start_date` | TEXT NOT NULL |
| `horizon` | INTEGER NOT NULL |

### pb_forecast_snapshot

Prognosemomentopname. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | INTEGER PRIMARY KEY CHECK(id=1) |
| `payload` | TEXT NOT NULL |
| `generated_at` | INTEGER NOT NULL |
| `generated_by` | TEXT NOT NULL |

### pb_handbook_history

Publicatiegeschiedenis van handboeken met gewijzigde hoofdstukken. Gedefinieerd in `handbooks.js`.

| Kolom | Type en regels |
|---|---|
| `id` | INTEGER PRIMARY KEY AUTOINCREMENT |
| `handbook` | TEXT NOT NULL |
| `version` | TEXT NOT NULL |
| `published_at` | INTEGER NOT NULL |
| `actor` | TEXT NOT NULL |
| `changed` | TEXT NOT NULL |
| `checks` | TEXT NOT NULL |

Indexen: `pb_handbook_history_book` (handbook,published_at)

### pb_handbooks

Gepubliceerde handboekversie per handboek (koppeling met het documentencentrum). Gedefinieerd in `handbooks.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `document_id` | TEXT NOT NULL |
| `version` | TEXT NOT NULL |
| `published_at` | INTEGER NOT NULL |
| `actor` | TEXT NOT NULL |
| `manifest` | TEXT NOT NULL |

### pb_messages

Berichten aan medewerkers. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | INTEGER PRIMARY KEY AUTOINCREMENT |
| `user_id` | TEXT |
| `ts` | INTEGER |
| `message` | TEXT |
| `read_at` | INTEGER |
| `title` | TEXT (toegevoegd met ALTER TABLE) |
| `custom_send_id` | TEXT (toegevoegd met ALTER TABLE) |

Indexen: `ux_pb_custom_message` (custom_send_id,user_id, uniek)

### pb_mfa

Tweestapsverificatie hoofdbeheerder. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `subject` | TEXT PRIMARY KEY |
| `secret` | TEXT NOT NULL |
| `enabled` | INTEGER NOT NULL DEFAULT 0 |
| `last_step` | INTEGER NOT NULL DEFAULT -1 |

### pb_mfa_challenges

Tijdelijke 2FA-uitdagingen. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `ticket` | TEXT PRIMARY KEY |
| `subject` | TEXT NOT NULL |
| `user_id` | TEXT |
| `role` | TEXT NOT NULL |
| `device_id` | TEXT |
| `expires` | INTEGER NOT NULL |

### pb_mfa_recovery

2FA-herstelcodes (gehasht). Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `subject` | TEXT NOT NULL |
| `hash` | TEXT NOT NULL |

Beperkingen: `PRIMARY KEY(subject,hash)`

### pb_mfa_setup

Tijdelijke 2FA-instelling. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `subject` | TEXT PRIMARY KEY |
| `secret` | TEXT NOT NULL |
| `expires` | INTEGER NOT NULL |
| `nonce` | TEXT NOT NULL |

### pb_migrations

Uitgevoerde genummerde databasemigraties (zie MIGRATIES.md). Gedefinieerd in `migrations.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `name` | TEXT NOT NULL |
| `checksum` | TEXT NOT NULL |
| `applied_at` | INTEGER NOT NULL |
| `actor` | TEXT NOT NULL |

### pb_mobile_navigation

Persoonlijke mobiele snelkoppelingen. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `owner` | TEXT PRIMARY KEY |
| `shortcuts` | TEXT NOT NULL |

### pb_native_push

Android-pushkoppeling. Gedefinieerd in `native-push.js`.

| Kolom | Type en regels |
|---|---|
| `device_id` | TEXT PRIMARY KEY |
| `user_id` | TEXT NOT NULL |
| `token` | TEXT UNIQUE |
| `credential_hash` | TEXT UNIQUE |
| `pair_hash` | TEXT UNIQUE |
| `pair_until` | INTEGER |
| `updated_at` | INTEGER NOT NULL |

Indexen: `pb_native_push_user` (user_id)

### pb_passkey_challenges

Tijdelijke passkey-uitdagingen. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `ticket` | TEXT PRIMARY KEY |
| `device_id` | TEXT NOT NULL |
| `user_id` | TEXT NOT NULL |
| `kind` | TEXT NOT NULL |
| `challenge` | TEXT NOT NULL |
| `expires` | INTEGER NOT NULL |
| `nonce` | TEXT NOT NULL |

### pb_passkeys

Passkeys/biometrie. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `device_id` | TEXT PRIMARY KEY |
| `user_id` | TEXT NOT NULL |
| `credential_id` | TEXT NOT NULL UNIQUE |
| `public_key` | TEXT NOT NULL |
| `counter` | INTEGER NOT NULL |

### pb_push_deliveries

Afleverstatus pushmeldingen. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `user_id` | TEXT NOT NULL |
| `device_id` | TEXT NOT NULL |
| `token_hash` | TEXT NOT NULL |
| `created_at` | INTEGER NOT NULL |
| `provider_accepted_at` | INTEGER |
| `received_at` | INTEGER |
| `shown_at` | INTEGER |
| `status` | TEXT NOT NULL |

Indexen: `pb_push_deliveries_device_idx` (device_id,created_at)

### pb_push_subscriptions

Webpush-abonnementen. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `endpoint` | TEXT PRIMARY KEY |
| `user_id` | TEXT NOT NULL |
| `p256dh` | TEXT NOT NULL |
| `auth` | TEXT NOT NULL |
| `created_at` | INTEGER NOT NULL |
| `last_success_at` | INTEGER |
| `device_id` | TEXT (toegevoegd met ALTER TABLE) |

### pb_push_test_throttle

Begrenzing testmeldingen. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `device_id` | TEXT PRIMARY KEY |
| `last_at` | INTEGER NOT NULL |

### pb_report_alerts

Rapportageproblemen. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `created` | INTEGER |
| `detail` | TEXT |

### pb_report_jobs

Status rapportagetaken. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `kind` | TEXT |
| `period` | TEXT |
| `status` | TEXT |
| `detail` | TEXT |
| `updated` | INTEGER |

### pb_report_mail

Instellingen automatische rapportages. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | INTEGER PRIMARY KEY |
| `value` | TEXT NOT NULL |

### pb_report_revalidation

Hercontrole geblokkeerde rapportages. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `stamp` | TEXT NOT NULL |
| `checked` | INTEGER NOT NULL |

### pb_restore_runs

Uitgevoerde herstelproeven. Gedefinieerd in `recovery.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `ts` | INTEGER NOT NULL |
| `source_id` | TEXT NOT NULL |
| `checkpoint_id` | TEXT NOT NULL |
| `valid` | INTEGER NOT NULL CHECK(valid=1) |

### pb_right_exceptions

Persoonlijke rechtenuitzonderingen. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `user_id` | TEXT NOT NULL |
| `permission` | TEXT NOT NULL |
| `enabled` | INTEGER NOT NULL |
| `expires` | INTEGER |

Beperkingen: `PRIMARY KEY(user_id,permission)`

Indexen: `pb_expiry_due` (expires)

### pb_right_expiry_log

Verlopen uitzonderingen. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `user_id` | TEXT NOT NULL |
| `permission` | TEXT NOT NULL |
| `expires` | INTEGER NOT NULL |

Beperkingen: `PRIMARY KEY(user_id,permission,expires)`

### pb_right_history

Geschiedenis rechtenwijzigingen. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | INTEGER PRIMARY KEY AUTOINCREMENT |
| `ts` | INTEGER NOT NULL |
| `actor` | TEXT NOT NULL |
| `actor_id` | TEXT |
| `scope` | TEXT NOT NULL |
| `target_id` | TEXT |
| `target_name` | TEXT |
| `permission` | TEXT |
| `action` | TEXT NOT NULL |
| `old_value` | TEXT |
| `new_value` | TEXT |
| `expires` | INTEGER |

### pb_rights_revision

Revisieteller rechten (cache). Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | INTEGER PRIMARY KEY |
| `stamp` | TEXT NOT NULL |

### pb_role_meta

Metadata rollen. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | INTEGER PRIMARY KEY |
| `created` | INTEGER NOT NULL |

### pb_role_rights

Standaardrechten per rol. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `role` | TEXT NOT NULL |
| `permission` | TEXT NOT NULL |
| `enabled` | INTEGER NOT NULL DEFAULT 0 |

Beperkingen: `PRIMARY KEY(role,permission)`

### pb_security_events

Beveiligingslogboek. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `ts` | INTEGER NOT NULL |
| `actor` | TEXT NOT NULL |
| `action` | TEXT NOT NULL |

### pb_security_incidents

Beveiligingsincidenten. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `kind` | TEXT NOT NULL |
| `source` | TEXT NOT NULL |
| `first_seen` | INTEGER NOT NULL |
| `last_seen` | INTEGER NOT NULL |
| `count` | INTEGER NOT NULL DEFAULT 1 |
| `account` | TEXT |
| `browser` | TEXT |
| `resolved_at` | INTEGER |
| `resolved_by` | TEXT |

Beperkingen: `UNIQUE(kind,source,first_seen)`

Indexen: `pb_security_incidents_recent` (last_seen DESC)

### pb_security_settings

Beveiligingsinstellingen (vergrendelingstijd). Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | INTEGER PRIMARY KEY |
| `idle_minutes` | INTEGER NOT NULL DEFAULT 5 |

### pb_session_devices

Koppeling sessie ↔ apparaat. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `nonce` | TEXT PRIMARY KEY |
| `device_id` | TEXT NOT NULL |

### pb_setting_history

Geschiedenis per instelling. Gedefinieerd in `app-settings.js`.

| Kolom | Type en regels |
|---|---|
| `id` | INTEGER PRIMARY KEY AUTOINCREMENT |
| `ts` | INTEGER NOT NULL |
| `setting` | TEXT NOT NULL |
| `old_value` | TEXT |
| `new_value` | TEXT |
| `actor` | TEXT NOT NULL |
| `reason` | TEXT |
| `source` | TEXT NOT NULL |

Indexen: `pb_setting_history_setting` (setting,ts), `pb_setting_history_ts` (ts)

### pb_shift_draft_archive

Archief conceptregistraties. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `owner` | TEXT NOT NULL |
| `key` | TEXT NOT NULL |
| `value` | TEXT NOT NULL |
| `updated` | INTEGER NOT NULL |
| `archived_at` | INTEGER NOT NULL |
| `published_version` | TEXT NOT NULL |

### pb_shift_drafts

Conceptregistraties. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `owner` | TEXT NOT NULL |
| `key` | TEXT NOT NULL |
| `value` | TEXT NOT NULL |
| `updated` | INTEGER NOT NULL |

Beperkingen: `PRIMARY KEY(owner,key)`

### pb_shift_history

Geschiedenis per dienst. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | INTEGER PRIMARY KEY AUTOINCREMENT |
| `key` | TEXT NOT NULL |
| `ts` | INTEGER NOT NULL |
| `actor` | TEXT NOT NULL |
| `action` | TEXT NOT NULL |
| `reason` | TEXT NOT NULL DEFAULT \'\' |
| `before_value` | TEXT |
| `after_value` | TEXT |

Indexen: `pb_shift_history_key_idx` (key,id), `pb_shift_history_recent` (ts DESC,id DESC)

### pb_shift_locks

Afgesloten diensten (beschermd door triggers). Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `key` | TEXT PRIMARY KEY |
| `closed_at` | INTEGER NOT NULL |
| `actor` | TEXT NOT NULL |

### pb_sync_floor

Deltasynchronisatie: ondergrens. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | INTEGER PRIMARY KEY CHECK(id=1) |
| `seq` | INTEGER NOT NULL |

### pb_sync_log

Deltasynchronisatie: wijzigingslog (triggers). Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `seq` | INTEGER PRIMARY KEY AUTOINCREMENT |
| `key` | TEXT NOT NULL |

### pb_sync_revision

Synchronisatierevisie. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | INTEGER PRIMARY KEY |
| `stamp` | TEXT NOT NULL |

### pb_system_checks

Systeemcontroles. Gedefinieerd in `system-status.js`.

| Kolom | Type en regels |
|---|---|
| `component` | TEXT PRIMARY KEY |
| `status` | TEXT NOT NULL |
| `detail` | TEXT NOT NULL |
| `checked_at` | INTEGER NOT NULL |
| `duration_ms` | INTEGER |

### pb_system_errors

Technisch foutenlogboek (ontdubbeld). Gedefinieerd in `system-status.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `first_seen` | INTEGER NOT NULL |
| `last_seen` | INTEGER NOT NULL |
| `source` | TEXT NOT NULL |
| `code` | TEXT NOT NULL |
| `occurrences` | INTEGER NOT NULL DEFAULT 1 |
| `resolved_at` | INTEGER |

Indexen: `pb_system_errors_time` (last_seen)

### pb_system_leases

Vergrendeling achtergrondtaken. Gedefinieerd in `system-status.js`.

| Kolom | Type en regels |
|---|---|
| `name` | TEXT PRIMARY KEY |
| `until_ms` | INTEGER NOT NULL |

### pb_system_samples

Meetwaarden systeemcontroles. Gedefinieerd in `system-status.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `component` | TEXT NOT NULL |
| `checked_at` | INTEGER NOT NULL |
| `ok` | INTEGER NOT NULL |
| `duration_ms` | INTEGER NOT NULL |

Indexen: `pb_system_samples_time` (checked_at)

### pb_temporary_functions

Tijdelijke functies. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `user_id` | TEXT NOT NULL |
| `role` | TEXT NOT NULL |
| `mode` | TEXT NOT NULL |
| `start_date` | TEXT NOT NULL |
| `end_date` | TEXT NOT NULL |
| `permissions` | TEXT NOT NULL |
| `windows` | TEXT NOT NULL |
| `created` | INTEGER NOT NULL |
| `revoked` | INTEGER |

Indexen: `pb_temp_user_dates` (user_id,start_date,end_date,revoked)

### pb_test_events

Testcentrum: simulatieboek (alleen staging). Gedefinieerd in `staging-worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `created` | INTEGER NOT NULL |
| `kind` | TEXT NOT NULL |
| `payload` | TEXT NOT NULL |

### pb_test_meta

Testcentrum: metadata (alleen staging). Gedefinieerd in `staging-worker.js`.

| Kolom | Type en regels |
|---|---|
| `key` | TEXT PRIMARY KEY |
| `value` | TEXT NOT NULL |

### pb_test_results

Testcentrum: praktijkresultaten (alleen staging). Gedefinieerd in `test-centre.js`.

| Kolom | Type en regels |
|---|---|
| `id` | INTEGER PRIMARY KEY AUTOINCREMENT |
| `test_id` | TEXT NOT NULL |
| `status` | TEXT NOT NULL |
| `note` | TEXT |
| `actor` | TEXT NOT NULL |
| `ts` | INTEGER NOT NULL |

Indexen: `pb_test_results_test` (test_id,ts)

### pb_test_runs

Testcentrum: automatische runs (alleen staging). Gedefinieerd in `test-centre.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `ts` | INTEGER NOT NULL |
| `actor` | TEXT NOT NULL |
| `passed` | INTEGER NOT NULL |
| `failed` | INTEGER NOT NULL |
| `results` | TEXT NOT NULL |

### pb_test_sets

Testcentrum: laatste testset (alleen staging). Gedefinieerd in `test-centre.js`.

| Kolom | Type en regels |
|---|---|
| `id` | INTEGER PRIMARY KEY CHECK(id=1) |
| `seed` | INTEGER NOT NULL |
| `count` | INTEGER NOT NULL |
| `options` | TEXT NOT NULL |
| `ts` | INTEGER NOT NULL |

### pb_ui_preferences

UI-voorkeuren (menu, dashboardindeling). Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `key` | TEXT PRIMARY KEY |
| `value` | TEXT NOT NULL |
| `version` | INTEGER NOT NULL |

### planner_data

Planner-sleutels (medewerkers, werkzaamheden, kwalificaties, instellingen, diensten session/…, procesbeheer). Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `key` | TEXT PRIMARY KEY |
| `value` | TEXT NOT NULL |
| `version` | INTEGER NOT NULL DEFAULT 1 |

### session_roles

Rol per sessie (historisch). Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `nonce` | TEXT PRIMARY KEY |
| `role` | TEXT NOT NULL |

### session_users

Gebruiker per sessie (historisch). Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `nonce` | TEXT PRIMARY KEY |
| `user_id` | TEXT NOT NULL |

### user_accounts

Medewerkersaccounts. Gedefinieerd in `worker.js`.

| Kolom | Type en regels |
|---|---|
| `id` | TEXT PRIMARY KEY |
| `name` | TEXT NOT NULL |
| `username` | TEXT NOT NULL UNIQUE COLLATE NOCASE |
| `role` | TEXT NOT NULL |
| `active` | INTEGER NOT NULL DEFAULT 1 |
| `pin_salt` | TEXT |
| `pin_hash` | TEXT |
| `activation_salt` | TEXT |
| `activation_hash` | TEXT |
| `failed` | INTEGER NOT NULL DEFAULT 0 |
| `fail_since` | INTEGER NOT NULL DEFAULT 0 |
| `pin_lookup` | TEXT (toegevoegd met ALTER TABLE) |
| `activation_lookup` | TEXT (toegevoegd met ALTER TABLE) |
| `person_id` | TEXT (toegevoegd met ALTER TABLE) |
| `last_login_at` | INTEGER (toegevoegd met ALTER TABLE) |

Indexen: `ux_user_activation_lookup` (activation_lookup, uniek), `ux_user_person_id` (person_id, uniek), `ux_user_pin_lookup` (pin_lookup, uniek)

## Triggers

- `pb_checklist_lock_delete`
- `pb_checklist_lock_update`
- `pb_rights_rev_delete`
- `pb_rights_rev_insert`
- `pb_rights_rev_update`
- `pb_shift_lock_`
- `pb_sync_log_`
- `pb_sync_v1_`
