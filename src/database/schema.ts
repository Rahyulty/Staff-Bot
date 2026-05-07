import Database from 'better-sqlite3';

export function initializeDatabase(db: Database.Database): void {
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');

    db.exec(`
        CREATE TABLE IF NOT EXISTS panels (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            request_channel_id TEXT NOT NULL,
            review_channel_id TEXT NOT NULL,
            log_channel_id TEXT,
            allowed_role_id TEXT NOT NULL,
            ticket_category_id TEXT NOT NULL,
            message_id TEXT,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS panel_fields (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            panel_id INTEGER NOT NULL,
            label TEXT NOT NULL,
            placeholder TEXT,
            style TEXT NOT NULL DEFAULT 'short',
            required INTEGER NOT NULL DEFAULT 1,
            position INTEGER NOT NULL,
            FOREIGN KEY (panel_id) REFERENCES panels(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            panel_id INTEGER NOT NULL,
            user_id TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'pending',
            review_message_id TEXT,
            ticket_channel_id TEXT,
            fields_data TEXT NOT NULL,
            reviewer_id TEXT,
            reason TEXT,
            created_at TEXT NOT NULL DEFAULT (datetime('now')),
            FOREIGN KEY (panel_id) REFERENCES panels(id) ON DELETE CASCADE
        );
    `);
}
