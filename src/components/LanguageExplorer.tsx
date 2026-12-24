"use client";

import { useState, type CSSProperties } from "react";
import { ArrowUpRight, Github } from "lucide-react";
import type { Content, Technology } from "@/lib/schema";
import TechIcon from "./TechIcon";

function mark(technology: Technology, size: number) {
  return technology.logo ? (
    <img src={technology.logo} alt="" width={size} height={size} />
  ) : (
    <TechIcon slug={technology.icon} color={technology.color} size={size} />
  );
}

export default function LanguageExplorer({
  content,
  available,
  onAll,
}: {
  content: Content;
  available: boolean;
  onAll?: () => void;
}) {
  const [selected, setSelected] = useState(0);
  const languages = content.technologies.filter(
    (t) => t.group === "Programming languages" && t.experience === "hands-on",
  );
  const current = languages[selected];
  if (!current) return null;
  const name = current.name.toLowerCase().replace(/^(html|css)\d$/, "$1");
  const projects = content.projects.filter(
    (p) =>
      !p.hidden &&
      p.sourceUrl &&
      (p.languages ?? [p.language]).some((language) => language?.toLowerCase() === name),
  );
  const showRepos = available && content.sections.some((s) => s.id === "projects" && s.enabled);
  return (
    <section className="primary-languages" style={{ "--ink": current.color } as CSSProperties}>
      <div className="section-label">
        <h3>Core languages</h3>
        <span>
          {String(selected + 1).padStart(2, "0")} / {languages.length}
        </span>
      </div>
      <div className="language-explorer">
        <div className="language-grid" role="group" aria-label="Core languages">
          {languages.map((language, index) => (
            <button
              key={language.id}
              aria-pressed={index === selected}
              style={{ "--ink": language.color } as CSSProperties}
              onClick={() => setSelected(index)}
            >
              {mark(language, 23)}
              {language.name}
            </button>
          ))}
          {onAll && (
            <button className="all-skills" onClick={onAll}>
              <ArrowUpRight size={23} />
              All skills
            </button>
          )}
        </div>
        <div className="language-detail" aria-live="polite">
          <div key={current.id}>
            {mark(current, 40)}
            <h4>{current.name}</h4>
            <p>{current.description}</p>
            {showRepos && projects.length > 0 && (
              <details>
                <summary>
                  <Github size={14} />
                  {projects.length} public {projects.length === 1 ? "project" : "projects"}
                </summary>
                {projects.map((project) => (
                  <a href={project.sourceUrl} key={project.id} target="_blank" rel="noreferrer">
                    {project.title}
                    <ArrowUpRight size={14} />
                  </a>
                ))}
              </details>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
