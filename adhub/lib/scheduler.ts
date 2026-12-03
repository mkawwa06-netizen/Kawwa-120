import { syncEverything } from "./sync";

const g = globalThis as unknown as { __adhubScheduler?: boolean };

/** Startet einen wiederkehrenden Sync im Serverprozess (SYNC_INTERVAL_HOURS, 0 = aus). */
export function startScheduler() {
  const hours = Number(process.env.SYNC_INTERVAL_HOURS ?? 6);
  if (g.__adhubScheduler || !(hours > 0)) return;
  g.__adhubScheduler = true;
  const run = async () => {
    const res = await syncEverything();
    for (const [org, list] of Object.entries(res)) for (const r of list) if (r.error) console.error(`[sync] ${org} ${r.platform}: ${r.error}`);
  };
  setTimeout(run, 30_000); // kurz nach dem Start einmal
  setInterval(run, hours * 3600_000).unref?.();
  console.log(`[sync] automatischer Sync alle ${hours} h aktiv`);
}
