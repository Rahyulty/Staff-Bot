import Database from 'better-sqlite3';
import path from 'path';
import { initializeDatabase } from './schema';

export interface Panel {
    id: number;
    name: string;
    request_channel_id: string;
    review_channel_id: string;
    log_channel_id: string | null;
    allowed_role_id: string;
    ticket_category_id: string;
    message_id: string | null;
    created_at: string;
}

export interface PanelField {
    id: number;
    panel_id: number;
    label: string;
    placeholder: string | null;
    style: 'short' | 'paragraph';
    required: number;
    position: number;
}

export interface Request {
    id: number;
    panel_id: number;
    user_id: string;
    status: 'pending' | 'approved' | 'denied';
    review_message_id: string | null;
    ticket_channel_id: string | null;
    fields_data: string;
    reviewer_id: string | null;
    reason: string | null;
    created_at: string;
}

const dbPath = path.join(process.cwd(), 'staff-bot.db');
const db = new Database(dbPath);
initializeDatabase(db);

// ── Panel queries ──

export function createPanel(data: {
    name: string;
    request_channel_id: string;
    review_channel_id: string;
    log_channel_id?: string;
    allowed_role_id: string;
    ticket_category_id: string;
}): Panel {
    const stmt = db.prepare(`
        INSERT INTO panels (name, request_channel_id, review_channel_id, log_channel_id, allowed_role_id, ticket_category_id)
        VALUES (@name, @request_channel_id, @review_channel_id, @log_channel_id, @allowed_role_id, @ticket_category_id)
    `);
    const result = stmt.run({
        name: data.name,
        request_channel_id: data.request_channel_id,
        review_channel_id: data.review_channel_id,
        log_channel_id: data.log_channel_id ?? null,
        allowed_role_id: data.allowed_role_id,
        ticket_category_id: data.ticket_category_id,
    });
    return getPanelById(Number(result.lastInsertRowid))!;
}

export function getPanelById(id: number): Panel | undefined {
    return db.prepare('SELECT * FROM panels WHERE id = ?').get(id) as Panel | undefined;
}

export function getPanelByChannelId(channelId: string): Panel | undefined {
    return db.prepare('SELECT * FROM panels WHERE request_channel_id = ?').get(channelId) as Panel | undefined;
}

export function getAllPanels(): Panel[] {
    return db.prepare('SELECT * FROM panels ORDER BY id').all() as Panel[];
}

export function getPanelByName(name: string): Panel | undefined {
    return db.prepare('SELECT * FROM panels WHERE name = ?').get(name) as Panel | undefined;
}

export function updatePanelMessageId(panelId: number, messageId: string): void {
    db.prepare('UPDATE panels SET message_id = ? WHERE id = ?').run(messageId, panelId);
}

export function updatePanelRole(panelId: number, roleId: string): void {
    db.prepare('UPDATE panels SET allowed_role_id = ? WHERE id = ?').run(roleId, panelId);
}

export function updatePanelReviewChannel(panelId: number, channelId: string): void {
    db.prepare('UPDATE panels SET review_channel_id = ? WHERE id = ?').run(channelId, panelId);
}

export function deletePanel(panelId: number): void {
    db.prepare('DELETE FROM panels WHERE id = ?').run(panelId);
}

// ── Panel Field queries ──

export function addPanelField(data: {
    panel_id: number;
    label: string;
    placeholder?: string;
    style: 'short' | 'paragraph';
    required: boolean;
}): PanelField {
    const count = countPanelFields(data.panel_id);
    if (count >= 5) {
        throw new Error('A panel can have a maximum of 5 fields (Discord modal limit).');
    }
    const stmt = db.prepare(`
        INSERT INTO panel_fields (panel_id, label, placeholder, style, required, position)
        VALUES (@panel_id, @label, @placeholder, @style, @required, @position)
    `);
    const result = stmt.run({
        panel_id: data.panel_id,
        label: data.label,
        placeholder: data.placeholder ?? null,
        style: data.style,
        required: data.required ? 1 : 0,
        position: count + 1,
    });
    return db.prepare('SELECT * FROM panel_fields WHERE id = ?').get(Number(result.lastInsertRowid)) as PanelField;
}

export function getPanelFields(panelId: number): PanelField[] {
    return db.prepare('SELECT * FROM panel_fields WHERE panel_id = ? ORDER BY position').all(panelId) as PanelField[];
}

export function countPanelFields(panelId: number): number {
    const row = db.prepare('SELECT COUNT(*) as count FROM panel_fields WHERE panel_id = ?').get(panelId) as { count: number };
    return row.count;
}

export function removePanelField(panelId: number, label: string): boolean {
    const result = db.prepare('DELETE FROM panel_fields WHERE panel_id = ? AND label = ?').run(panelId, label);
    return result.changes > 0;
}

// ── Request queries ──

export function createRequest(data: {
    panel_id: number;
    user_id: string;
    fields_data: string;
}): Request {
    const stmt = db.prepare(`
        INSERT INTO requests (panel_id, user_id, fields_data)
        VALUES (@panel_id, @user_id, @fields_data)
    `);
    const result = stmt.run(data);
    return db.prepare('SELECT * FROM requests WHERE id = ?').get(Number(result.lastInsertRowid)) as Request;
}

export function getRequestById(id: number): Request | undefined {
    return db.prepare('SELECT * FROM requests WHERE id = ?').get(id) as Request | undefined;
}

export function updateRequestReviewMessage(requestId: number, messageId: string): void {
    db.prepare('UPDATE requests SET review_message_id = ? WHERE id = ?').run(messageId, requestId);
}

export function updateRequestStatus(requestId: number, status: 'approved' | 'denied', reviewerId: string, reason: string | null): void {
    db.prepare('UPDATE requests SET status = ?, reviewer_id = ?, reason = ? WHERE id = ?').run(status, reviewerId, reason, requestId);
}

export function updateRequestTicketChannel(requestId: number, channelId: string): void {
    db.prepare('UPDATE requests SET ticket_channel_id = ? WHERE id = ?').run(channelId, requestId);
}

export function getRequestByTicketChannel(channelId: string): Request | undefined {
    return db.prepare('SELECT * FROM requests WHERE ticket_channel_id = ?').get(channelId) as Request | undefined;
}
