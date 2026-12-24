import projects from "./projects.json";
import rawTechnologies from "./technologies.json";
import { technologySchema, type Content } from "@/lib/schema";
import { eventHorizonTheme } from "@/lib/theme";

const technologies = technologySchema.array().parse(rawTechnologies);

const entry = (id: string, title: string, body: string, subtitle = "", period = "", url = "") => ({
  id,
  title,
  body,
  subtitle,
  period,
  url,
});
export const defaults: Content = {
  profile: {
    name: "Abhijith Krishna G",
    role: "Full-Stack Developer",
    tagline: "MCA student · Developer · Bangalore",
    email: "abhijithkrishnag234@gmail.com",
    phone: "+91 903 682 6241",
    birthday: "March 2, 2004",
    location: "Bangalore, Karnataka, India",
    avatar: "/assets/hero.png",
    github: "https://github.com/uselessbruh-stack",
    linkedin: "https://www.linkedin.com/in/abhijith-krishna-g-1b8970263/",
    instagram: "https://www.instagram.com/useless.bruh/",
    intro:
      "Student of technology and innovation — blending bioinformatics, computer science, and statistics to create impactful solutions.",
    bio: "I've completed my Bachelor's in Bioinformatics, Computer Science, and Statistics, and I'm now pursuing my Master's in Computer Applications. I enjoy combining analytical thinking with creativity, turning data and code into meaningful solutions.\n\nMy goal is to build projects that are functional, technically strong, intuitive, and impactful. I love exploring how technology can solve real-world problems and bring ideas to life.",
  },
  sections: [
    {
      id: "about",
      label: "About",
      enabled: true,
      eyebrow: "A little about me",
      title: "Curiosity, turned into code.",
      description: "A developer at the intersection of science, software, and a good idea.",
    },
    {
      id: "academics",
      label: "Academics",
      enabled: true,
      eyebrow: "The journey so far",
      title: "Always a student.",
      description: "Foundations, milestones, and everything I’m learning along the way.",
    },
    {
      id: "projects",
      label: "Projects",
      enabled: true,
      eyebrow: "Things I’ve made",
      title: "Ideas in the wild.",
      description: "Useful tools, late-night experiments, and a little creative chaos.",
    },
    {
      id: "skills",
      label: "Skills",
      enabled: true,
      eyebrow: "My toolbox",
      title: "Many tools. One curiosity.",
      description: "The languages, frameworks, and tools behind my work.",
    },
    {
      id: "contact",
      label: "Contact",
      enabled: true,
      eyebrow: "Let’s connect",
      title: "Something on your mind?",
      description: "An idea, a collaboration, or just a hello. I’d love to hear it.",
    },
  ],
  services: [
    entry(
      "full-stack",
      "Full-Stack Development",
      "React, Next.js, Node.js, Flask, FastAPI, and databases — from the interface to the API.",
    ),
    entry(
      "ai-nlp",
      "AI, ML & NLP",
      "Transformer models, semantic similarity, embeddings, and handwritten text recognition pipelines.",
    ),
    entry(
      "desktop-apps",
      "Desktop Applications",
      "PyQt, Electron, QScintilla, and terminal integrations for useful desktop tools.",
    ),
    entry(
      "scientific-computing",
      "Scientific Computing",
      "Python, R, Biopython, and BioPerl for sequence analysis, biological data, and statistics.",
    ),
  ],
  facts: [
    entry(
      "builder",
      "Personal Builder",
      "I often create projects for my own satisfaction: tools and applications that make life easier. I enjoy seeing small ideas turn into something useful.",
    ),
    entry(
      "creative",
      "Creative Coder",
      "Quirky games, visualizations, and coding experiments help me learn faster and explore beyond textbooks.",
    ),
    entry(
      "experimenting",
      "Always Experimenting",
      "I'm curious about new technologies and approaches. Sometimes I test an idea simply to see how it works.",
    ),
    entry(
      "curiosity",
      "Tea & Curiosity",
      "A cup of tea, a research paper, or a coding challenge. Curiosity keeps me learning something new every day.",
    ),
  ],
  education: [
    entry(
      "pes",
      "PES University, Banashankari",
      "Deepening my expertise in computer science, software development, and modern technologies through practical projects.",
      "Master of Computer Applications · Ongoing",
      "2025 — Present",
    ),
    entry(
      "reva",
      "REVA University, Yelahanka",
      "An interdisciplinary foundation in programming, analytical thinking, web development, interface design, and content management.",
      "B.Sc. · Bioinformatics, Statistics & Computer Science",
      "2022 — 2025",
    ),
    entry(
      "school",
      "Vagdevi Vilas School, Marathahalli",
      "Built strong foundations in academics, discipline, and problem-solving, shaping my curiosity and approach to learning.",
      "Schooling",
      "2007 — 2022",
    ),
  ],
  achievements: [
    entry(
      "foss",
      "FOSS Fest Winter Hackathon 2025 Winner",
      "Part of the winning team, competing against more than 500 teams worldwide in this Amsterdam-based online event. Our team developed Enhanced TELEports for Ubuntu Touch. As the main backend developer, I led backend development and integration.\n\nBuilt on Telegram's TDLib with a QML frontend and C++ backend, the project introduced additional features and performance improvements to the existing TELEports client.",
      "Enhanced TELEports · Backend Development",
      "2025 · €1,000 prize",
      "https://github.com/uselessbruh-stack/TELEports",
    ),
  ],
  interests: ["Gaming", "Photography", "Music", "Travel", "Technology", "Tea"],
  projects,
  technologies,
  theme: eventHorizonTheme,
};
