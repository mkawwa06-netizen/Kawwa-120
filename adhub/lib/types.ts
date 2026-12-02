export type Platform = "google" | "meta" | "tiktok" | "linkedin" | "youtube";
export type Status = "active" | "paused" | "draft" | "ended";

export interface DailyMetric {
  date: string; // YYYY-MM-DD
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
}

export interface Campaign {
  id: string;
  name: string;
  platform: Platform;
  status: Status;
  budget: number; // in EUR
  budgetPeriod?: "daily" | "total"; // Standard: total
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  startDate: string; // ISO
  endDate: string | null;
  daily?: DailyMetric[]; // letzte 90 Tage, falls verfügbar
}

export const PLATFORMS: Record<Platform, { label: string; color: string }> = {
  google: { label: "Google Ads", color: "#4285f4" },
  meta: { label: "Meta Ads", color: "#0866ff" },
  tiktok: { label: "TikTok Ads", color: "#fe2c55" },
  linkedin: { label: "LinkedIn Ads", color: "#0a66c2" },
  youtube: { label: "YouTube Ads", color: "#ff0000" },
};

export const STATUS_LABEL: Record<Status, string> = {
  active: "Aktiv",
  paused: "Pausiert",
  draft: "Entwurf",
  ended: "Beendet",
};
