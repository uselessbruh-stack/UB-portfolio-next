import Portfolio from "@/components/Portfolio";
import { getPortfolio } from "@/lib/store";
export const dynamic = "force-dynamic";
export default async function Home() {
  const { content, sync } = await getPortfolio();
  return (
    <Portfolio
      content={{ ...content, projects: content.projects.filter((project) => !project.hidden) }}
      sync={sync}
    />
  );
}
