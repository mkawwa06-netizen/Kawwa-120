import CampaignManager from "@/components/CampaignManager";
import { listCampaigns } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Campaigns() {
  return (
    <>
      <h1>Kampagnen</h1>
      <p className="lead">Alle deine Anzeigen-Kampagnen auf einen Blick, egal ob bei Google, Meta oder TikTok.</p>
      <CampaignManager initial={await listCampaigns()} />
    </>
  );
}
