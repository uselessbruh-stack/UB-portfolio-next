import skills from "../data/technologies.json";
import type { Content, Technology } from "./schema";

export const eventHorizonTheme = {
  accent: "#ffa457",
  secondary: "#67e6cf",
  motion: true,
  intensity: 0.9,
};

const skillColors = new Map(skills.map(({ id, color }) => [id, color]));
export function migrateOriginalTheme(content: Content): Content {
  const palette = [content.theme.accent, content.theme.secondary].join("/").toLowerCase();
  const inherited = ["#dec18a/#8baed1", "#b69cff/#64e5ed"].includes(palette);
  const theme = inherited
    ? { ...content.theme, accent: eventHorizonTheme.accent, secondary: eventHorizonTheme.secondary }
    : content.theme;
  return {
    ...content,
    theme,
    technologies: content.technologies.map((technology) =>
      ["#dec18a", "#b69cff"].includes(technology.color.toLowerCase())
        ? { ...technology, color: skillColors.get(technology.id) ?? theme.accent }
        : technology,
    ),
  };
}
const originalNames = new Set(
  [
    "Python",
    "Perl",
    "JavaScript",
    "TypeScript",
    "R",
    "PHP",
    "C",
    "C#",
    "C++",
    "Lua",
    "HTML5",
    "CSS3",
    "React",
    "React Native",
    "Angular",
    "Vue.js",
    "Bootstrap",
    "Tailwind",
    "QML (UI for Qt)",
    "Vite (frontend build tool)",
    "Next.js",
    "Django (Python)",
    "Flask (Python)",
    "FastAPI (Python)",
    "Express (Node.js)",
    "Node.js",
    "Minimal API (.NET)",
    ".NET",
    "Tkinter (Python GUI)",
    "Electron",
    "PyQT (Python GUI)",
    "Qt (C++)",
    "SQLite",
    "PostgreSQL",
    "MySQL",
    "MongoDB",
    "Firebase",
    "Git",
    "Docker",
    "Postman",
    "TensorFlow",
    "PyTorch",
    "Pandas",
    "NumPy",
    "scikit-learn",
  ].map((name) => name.toLowerCase()),
);
const canonicalName = (name: string) => {
  const clean = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  const aliases: Record<string, string> = {
    react: "reactjs",
    tailwind: "tailwindcss",
    vitefrontendbuildtool: "vite",
    flaskpython: "flask",
    fastapipython: "fastapi",
    expressnodejs: "expressjs",
    tkinterpythongui: "tkinter",
    pyqtpythongui: "pyqt5",
  };
  return aliases[clean] ?? clean;
};
export function migrateOriginalInventory(content: Content, inventory: Technology[]): Content {
  if (!content.technologies.some((technology) => /^tech-\d+$/.test(technology.id))) return content;
  const previous = new Map(
    content.technologies.map((technology) => [canonicalName(technology.name), technology]),
  );
  const imported = inventory.map((technology) => {
    const old = previous.get(canonicalName(technology.name));
    return old
      ? {
          ...technology,
          logo: old.logo || technology.logo,
          color: old.color === "#dec18a" ? technology.color : old.color,
        }
      : technology;
  });
  const names = new Set(imported.map((technology) => canonicalName(technology.name)));
  const custom = content.technologies.filter(
    (technology) =>
      (!/^tech-\d+$/.test(technology.id) || !originalNames.has(technology.name.toLowerCase())) &&
      !names.has(canonicalName(technology.name)),
  );
  return { ...content, technologies: [...imported, ...custom] };
}
