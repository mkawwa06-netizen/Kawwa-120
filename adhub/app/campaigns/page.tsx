import CampaignManager from "@/components/CampaignManager";
import { listCampaigns } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Campaigns() {
  return (<><h1>Kampagnen</h1><CampaignManager initial={await listCampaigns()} /></>);
}
