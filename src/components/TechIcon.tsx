import {
  BrainCircuit,
  Coffee,
  CheckCheck,
  Cloud,
  Code2,
  Database,
  Dna,
  Files,
  Layers3,
  LayoutTemplate,
  Network,
  ScanText,
  ShieldCheck,
  Terminal,
  ChartNoAxesCombined,
} from "lucide-react";
import { technologyIconLookup as lookup } from "@/data/technology-icons";
const concepts: Record<string, typeof Code2> = {
  brain: BrainCircuit,
  java: Coffee,
  code: Code2,
  database: Database,
  dna: Dna,
  files: Files,
  layers: Layers3,
  layout: LayoutTemplate,
  network: Network,
  scan: ScanText,
  shield: ShieldCheck,
  terminal: Terminal,
  cloud: Cloud,
  check: CheckCheck,
  chart: ChartNoAxesCombined,
};
export default function TechIcon({
  slug,
  color,
  size = 24,
}: {
  slug: string;
  color?: string;
  size?: number;
}) {
  const icon = lookup.get(slug);
  const Concept = concepts[slug];
  if (Concept) return <Concept size={size} color={color} strokeWidth={1.4} aria-hidden="true" />;
  return icon ? (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color || `#${icon.hex}`}
      aria-hidden="true"
    >
      <path d={icon.path} />
    </svg>
  ) : (
    <span className="tech-fallback" style={{ color }} aria-hidden="true">
      {slug === "csharp" ? "C#" : slug.slice(0, 2).toUpperCase() || "</>"}
    </span>
  );
}
