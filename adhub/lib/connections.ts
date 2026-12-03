import { db } from "./db";

/** Verbindungsdaten (Tokens) einer Firma zu einer Plattform. */
export function getConnection<T>(orgId: string, platform: string): T | null {
  const row = db().prepare("SELECT data FROM connections WHERE org_id = ? AND platform = ?").get(orgId, platform) as { data: string } | undefined;
  return row ? (JSON.parse(row.data) as T) : null;
}
export function saveConnection(orgId: string, platform: string, data: unknown) {
  db().prepare("INSERT INTO connections (org_id, platform, data) VALUES (?, ?, ?) ON CONFLICT(org_id, platform) DO UPDATE SET data = excluded.data")
    .run(orgId, platform, JSON.stringify(data));
}
export function clearConnection(orgId: string, platform: string) {
  db().prepare("DELETE FROM connections WHERE org_id = ? AND platform = ?").run(orgId, platform);
}
export function orgsWithConnections(): string[] {
  return (db().prepare("SELECT DISTINCT org_id FROM connections").all() as { org_id: string }[]).map((r) => r.org_id);
}
