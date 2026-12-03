export type Role = "owner" | "member" | "viewer";
const RANK: Record<Role, number> = { viewer: 0, member: 1, owner: 2 };
export const can = (role: Role, min: Role) => RANK[role] >= RANK[min];
export const ROLE_LABEL: Record<Role, string> = { owner: "Inhaber", member: "Mitarbeiter", viewer: "Nur lesen" };
export const ROLE_HELP: Record<Role, string> = {
  owner: "Darf alles: Konten verbinden, Team verwalten, Kampagnen bearbeiten.",
  member: "Darf Zahlen ansehen, aktualisieren und Kampagnen vormerken.",
  viewer: "Darf alles ansehen, aber nichts ändern.",
};
export const isRole = (v: unknown): v is Role => v === "owner" || v === "member" || v === "viewer";
