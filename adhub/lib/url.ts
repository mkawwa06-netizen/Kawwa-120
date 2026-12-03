/**
 * Absolute Adresse für Weiterleitungen. Hinter einem Hoster kennt der Server seine öffentliche Adresse
 * oft nicht (req.url zeigt dann z. B. auf 0.0.0.0), deshalb zuerst APP_URL, dann die Header des Proxys.
 */
export function absolute(req: Request, path: string): URL {
  const configured = process.env.APP_URL?.trim();
  if (configured) return new URL(path, configured);
  const h = req.headers;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto")?.split(",")[0] ?? (host?.startsWith("localhost") || host?.startsWith("127.") ? "http" : "https");
  return host ? new URL(path, `${proto}://${host}`) : new URL(path, req.url);
}
