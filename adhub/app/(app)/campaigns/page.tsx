import CampaignManager from "@/components/CampaignManager";
import { listCampaigns } from "@/lib/store";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function Campaigns() {
  const s = await requireSession();
  return (
    <>
      <h1>Kampagnen</h1>
      <p className="lead">Alle deine Anzeigen-Kampagnen auf einen Blick, egal ob bei Google, Meta oder TikTok.</p>
      <CampaignManager initial={await listCampaigns(s.org.id)} canEdit={can(s.role, "member")} />
    </>
  );
}
