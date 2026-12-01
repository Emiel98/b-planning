import sqlite3
import unittest

class D1PermissionsMigrationTest(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.db.row_factory = sqlite3.Row
        self.db.execute("""CREATE TABLE pb_role_rights(
            role TEXT NOT NULL, permission TEXT NOT NULL,
            enabled INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY(role, permission))""")
        self.db.execute("""CREATE TABLE pb_role_meta(
            id INTEGER PRIMARY KEY, created INTEGER NOT NULL)""")
        self.db.execute("INSERT INTO pb_role_meta(id,created) VALUES(1,123)")
        # Simuleer bestaande instellingen die nooit door de migratie overschreven mogen worden.
        self.db.execute("INSERT INTO pb_role_rights VALUES('supervisor','dienst.bewerken',0)")
        self.db.execute("INSERT INTO pb_role_rights VALUES('operator','vakantie.eigen_bekijken',0)")
        self.db.execute("""CREATE TABLE user_accounts(
            id TEXT PRIMARY KEY, name TEXT, role TEXT, active INTEGER)""")
        self.db.execute("INSERT INTO user_accounts VALUES('u1','Test Operator','operator',1)")

    def tearDown(self):
        self.db.close()

    def test_additive_rights_migration_preserves_existing_choices(self):
        self.db.execute("""CREATE TABLE IF NOT EXISTS pb_right_history(
            id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL,
            actor TEXT NOT NULL, actor_id TEXT, scope TEXT NOT NULL,
            target_id TEXT, target_name TEXT, permission TEXT, action TEXT NOT NULL,
            old_value TEXT, new_value TEXT, expires INTEGER)""")
        roles = ("supervisor", "second", "operator")
        extra = [
            ("dienst.historisch_wijzigen", ("supervisor",)),
            ("uren.corrigeren", ("supervisor",)),
            ("ziekte.registreren", ("supervisor", "second")),
            ("vakantie.alle_bekijken", ("supervisor", "second")),
            ("vakantie.eigen_bekijken", roles),
            ("operators.toevoegen", ("supervisor",)),
            ("operators.wijzigen", ("supervisor",)),
            ("operators.verwijderen", ()),
            ("kwalificaties.bekijken", roles),
            ("werkzaamheden.bekijken", roles),
            ("operators.minimum_bekijken", roles),
            ("uren.eigen_bekijken", roles),
        ]
        for permission, allowed in extra:
            for role in roles:
                self.db.execute(
                    "INSERT OR IGNORE INTO pb_role_rights(role,permission,enabled) VALUES(?,?,?)",
                    (role, permission, int(role in allowed)))
        self.db.execute(
            "UPDATE pb_role_rights SET enabled=0 WHERE permission='operators.verwijderen'")
        self.assertEqual(self.db.execute(
            "SELECT enabled FROM pb_role_rights WHERE role='supervisor' AND permission='dienst.bewerken'"
        ).fetchone()[0], 0)
        self.assertEqual(self.db.execute(
            "SELECT enabled FROM pb_role_rights WHERE role='operator' AND permission='vakantie.eigen_bekijken'"
        ).fetchone()[0], 0)
        self.assertEqual(self.db.execute(
            "SELECT enabled FROM pb_role_rights WHERE role='supervisor' AND permission='ziekte.registreren'"
        ).fetchone()[0], 1)
        self.assertEqual(self.db.execute(
            "SELECT enabled FROM pb_role_rights WHERE role='second' AND permission='ziekte.registreren'"
        ).fetchone()[0], 1)
        self.assertEqual(self.db.execute(
            "SELECT enabled FROM pb_role_rights WHERE role='operator' AND permission='ziekte.registreren'"
        ).fetchone()[0], 0)
        self.assertEqual(self.db.execute(
            "SELECT COUNT(*) FROM pb_role_rights WHERE permission='operators.verwijderen' AND enabled=1"
        ).fetchone()[0], 0)

    def test_exceptions_expiry_and_history_schema_and_audit(self):
        self.db.execute("""CREATE TABLE IF NOT EXISTS pb_right_exceptions(
            user_id TEXT NOT NULL, permission TEXT NOT NULL, enabled INTEGER NOT NULL,
            expires INTEGER, PRIMARY KEY(user_id,permission))""")
        self.db.execute("""CREATE TABLE IF NOT EXISTS pb_right_expiry_log(
            user_id TEXT NOT NULL, permission TEXT NOT NULL, expires INTEGER NOT NULL,
            PRIMARY KEY(user_id,permission,expires))""")
        self.db.execute("""CREATE TABLE IF NOT EXISTS pb_right_history(
            id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL,
            actor TEXT NOT NULL, actor_id TEXT, scope TEXT NOT NULL,
            target_id TEXT, target_name TEXT, permission TEXT, action TEXT NOT NULL,
            old_value TEXT, new_value TEXT, expires INTEGER)""")
        now = 2000
        self.db.execute("INSERT INTO pb_right_exceptions VALUES('u1','uren.eigen_bekijken',1,1000)")
        expired = self.db.execute("""SELECT e.user_id,e.permission,e.enabled,e.expires,u.name
            FROM pb_right_exceptions e LEFT JOIN user_accounts u ON u.id=e.user_id
            WHERE e.expires IS NOT NULL AND e.expires<=?""", (now,)).fetchall()
        self.assertEqual(len(expired), 1)
        item = expired[0]
        inserted = self.db.execute(
            "INSERT OR IGNORE INTO pb_right_expiry_log(user_id,permission,expires) VALUES(?,?,?)",
            (item["user_id"], item["permission"], item["expires"])).rowcount
        if inserted:
            self.db.execute("""INSERT INTO pb_right_history(
                ts,actor,actor_id,scope,target_id,target_name,permission,action,
                old_value,new_value,expires) VALUES(?,?,?,?,?,?,?,?,?,?,?)""",
                (now, "Automatisch", None, "medewerker", item["user_id"],
                 item["name"], item["permission"], "Tijdelijke bevoegdheid verlopen",
                 "Toegekend", "Verlopen", item["expires"]))
        # Herhaald uitvoeren mag geen dubbele vervalregistratie maken.
        duplicate = self.db.execute(
            "INSERT OR IGNORE INTO pb_right_expiry_log(user_id,permission,expires) VALUES(?,?,?)",
            (item["user_id"], item["permission"], item["expires"])).rowcount
        self.assertEqual(duplicate, 0)
        self.assertEqual(self.db.execute(
            "SELECT COUNT(*) FROM pb_right_history WHERE action='Tijdelijke bevoegdheid verlopen'"
        ).fetchone()[0], 1)

if __name__ == "__main__":
    unittest.main()
