import { homeChart } from "@/lib/chart";
import OnLoop from "@/components/OnLoop";


export default async function Page() {
  const chart = await homeChart();
  return <OnLoop chart={chart} />;
}
