"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import {
  ArrowDownRight,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  BrainCircuit,
  CalendarDays,
  Check,
  ChevronDown,
  Code2,
  Coffee,
  Cpu,
  ExternalLink,
  FlaskConical,
  Github,
  Instagram,
  Layers3,
  Linkedin,
  LoaderCircle,
  Mail,
  MapPin,
  Monitor,
  Pause,
  Phone,
  Play,
  Search,
  Send,
  Star,
  Trophy,
  X,
} from "lucide-react";
import type { Content, Entry, Project, SectionId } from "@/lib/schema";
import Krish from "./Krish";
import Horizon from "./Horizon";
import CosmicBackground from "./CosmicBackground";
import CosmicCursor from "./CosmicCursor";
import { OrbitIllustration, SkyViewer } from "./Orbit";
import LanguageExplorer from "./LanguageExplorer";
import TechIcon from "./TechIcon";

const serviceIcons = [Code2, BrainCircuit, Monitor, FlaskConical];
const serviceGroups = new Map(
  Object.entries({
    "full-stack": ["Frontend development", "Backend development", "Databases & Firebase"],
    "ai-nlp": ["AI, ML & NLP tools", "Machine learning & language pipelines"],
    "desktop-apps": ["Desktop application development"],
    "scientific-computing": ["Bioinformatics & scientific computing"],
  }),
);
const factIcons = [Layers3, Cpu, FlaskConical, Coffee];
export default function Portfolio({
  content,
  sync,
}: {
  content: Content;
  sync: { available: boolean; syncedAt: string | null };
}) {
  const { profile, theme } = content;
  const sections = content.sections.filter((section) => section.enabled);
  const [active, setActive] = useState<SectionId>(sections[0].id);
  const [contacts, setContacts] = useState(false);
  const [motion, setMotion] = useState(theme.motion);
  const [intro, setIntro] = useState<"waiting" | "playing" | "done">(
    theme.motion ? "waiting" : "done",
  );
  const arriving = intro !== "done";
  const arrival = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (intro === "done") return;
    const finish = () => setIntro("done");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) {
      finish();
      return;
    }
    const skip = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };
    window.addEventListener("keydown", skip);
    reduced.addEventListener("change", finish);
    let cancelled = false;
    let frame = 0;
    let timer: number;
    if (intro === "waiting") {
      // Reload may restore a previous scroll offset. Always reveal from the viewport center.
      const start = () => {
        if (cancelled || frame) return;
        frame = requestAnimationFrame(() => {
          window.scrollTo({ top: 0, behavior: "instant" });
          setIntro("playing");
        });
      };
      const images = arrival.current?.querySelectorAll("img") ?? [];
      void Promise.allSettled(Array.from(images, (image) => image.decode())).then(start);
      timer = window.setTimeout(start, 3000);
    } else {
      // Only count playback time. Hydration and image decoding can take several seconds.
      timer = window.setTimeout(finish, 6500);
    }
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      window.removeEventListener("keydown", skip);
      reduced.removeEventListener("change", finish);
    };
  }, [intro]);
  const sectionCopy = sections.find((section) => section.id === active)!;
  const style = { "--accent": theme.accent, "--secondary": theme.secondary } as CSSProperties;
  const [skillGroup, setSkillGroup] = useState("all");
  function navigate(id: SectionId, group = "all") {
    setIntro("done");
    setSkillGroup(group);
    setActive(id);
    document.getElementById("main-panel")?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "start",
    });
  }
  return (
    <div
      className="portfolio-root"
      style={style}
      data-motion={motion}
      data-arriving={arriving}
      data-intro={intro}
      onClickCapture={(event) => {
        if (
          !(event.target instanceof Element) ||
          !motion ||
          matchMedia("(prefers-reduced-motion: reduce)").matches
        )
          return;
        const target = event.target.closest(
          "button:not(:disabled, .launch-star), .button, .socials a",
        );
        if (!target) return;
        target.animate(
          [
            { scale: ".945", filter: "brightness(1.35)" },
            { scale: "1.024", filter: "brightness(1.13)", offset: 0.58 },
            { scale: "1", filter: "brightness(1)" },
          ],
          { duration: 305, easing: "ease-out" },
        );
      }}
    >
      <CosmicBackground {...theme} motion={motion && !arriving} />
      <CosmicCursor accent={theme.accent} secondary={theme.secondary} />
      {arriving && (
        <>
          <div
            ref={arrival}
            className="arrival"
            onAnimationEnd={(event) => {
              if (event.target === event.currentTarget && event.animationName === "arrival-end")
                setIntro("done");
            }}
          >
            <Krish />
            <Horizon />
            <div className="star-burst" aria-hidden="true">
              {Array.from({ length: 42 }, (_, i) => (
                <i
                  key={i}
                  style={
                    {
                      "--angle": i * 137.508 + "deg",
                      "--delay": 4160 + (i % 7) * 43 + "ms",
                    } as CSSProperties
                  }
                />
              ))}
            </div>
          </div>
          <button className="skip-arrival" onClick={() => setIntro("done")}>
            Skip intro <ArrowRight size={14} />
          </button>
        </>
      )}
      <a href="#main-panel" className="skip-link">
        Skip to content
      </a>
      <header className="masthead">
        <Link className="monogram" href="/" aria-label="UB portfolio home">
          U<span>B</span>
        </Link>
        <span className="masthead-note">INDEPENDENT MIND. ENDLESS CURIOSITY.</span>
        <SkyViewer motion={motion} />
        <button
          className="motion-toggle"
          onClick={() => setMotion(!motion)}
          aria-label={motion ? "Pause background animation" : "Play background animation"}
          aria-pressed={motion}
        >
          {motion ? <Pause size={13} /> : <Play size={13} />}
          <span>{motion ? "Pause sky" : "Play sky"}</span>
        </button>
      </header>
      <div className="portfolio-layout">
        <aside className="profile-panel">
          <div className="profile-top">
            <div className="avatar-wrap">
              <img
                className="avatar"
                src={profile.avatar || "/assets/hero.png"}
                alt={profile.name}
                width="168"
                height="168"
              />
              <span className="avatar-orbit" />
            </div>
            <div className="profile-intro">
              <div className="status-label">
                <span />
                Building & exploring
              </div>
              <h1>{profile.name}</h1>
              <p className="role-badge">{profile.role}</p>
              <p className="profile-tagline">{profile.tagline}</p>
            </div>
            <button
              className="contacts-toggle"
              aria-label="Contact details"
              onClick={() => setContacts(!contacts)}
              aria-expanded={contacts}
              aria-controls="profile-contacts"
            >
              <ChevronDown size={18} />
              <span>Contacts</span>
            </button>
          </div>
          <div id="profile-contacts" className={`profile-details ${contacts ? "is-open" : ""}`}>
            <div className="profile-divider" />
            <div className="contact-list">
              <ContactLine
                icon={Mail}
                title="Email"
                value={profile.email}
                href={`mailto:${profile.email}`}
              />
              {profile.phone && (
                <ContactLine
                  icon={Phone}
                  title="Phone"
                  value={profile.phone}
                  href={`tel:${profile.phone.replace(/[^+\d]/g, "")}`}
                />
              )}
              {profile.birthday && (
                <ContactLine icon={CalendarDays} title="Birthday" value={profile.birthday} />
              )}
              <ContactLine icon={MapPin} title="Based in" value={profile.location} />
            </div>
            <div className="profile-divider" />
            <div className="socials">
              {profile.github && (
                <a href={profile.github} target="_blank" rel="noreferrer" aria-label="GitHub">
                  <Github size={18} />
                </a>
              )}
              {profile.linkedin && (
                <a href={profile.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn">
                  <Linkedin size={18} />
                </a>
              )}
              {profile.instagram && (
                <a href={profile.instagram} target="_blank" rel="noreferrer" aria-label="Instagram">
                  <Instagram size={18} />
                </a>
              )}
              <a href={`mailto:${profile.email}`} aria-label="Email">
                <Mail size={18} />
              </a>
            </div>
            <p className="sidebar-footnote">
              A little science.
              <br />A lot of possibility.
              <ArrowDownRight size={23} />
            </p>
          </div>
        </aside>
        <main className="content-panel" id="main-panel" tabIndex={-1}>
          <nav className="portfolio-nav" aria-label="Portfolio sections">
            {sections.map((section) => (
              <button
                key={section.id}
                onClick={() => navigate(section.id)}
                aria-current={active === section.id ? "page" : undefined}
                className={active === section.id ? "active" : ""}
              >
                {section.label}
                {active === section.id && <span className="nav-dot" />}
              </button>
            ))}
          </nav>
          <div className="section-content" key={active}>
            <header className="section-heading">
              <div className="heading-copy">
                <p className="eyebrow">
                  <span />
                  {sectionCopy.eyebrow}
                </p>
                <h2>{sectionCopy.title}</h2>
                <p>{sectionCopy.description}</p>
              </div>
              <OrbitIllustration start={sections.indexOf(sectionCopy)} />
            </header>
            {active === "about" && (
              <About content={content} available={sync.available} navigate={navigate} />
            )}
            {active === "academics" && <Academics content={content} />}
            {active === "projects" && <Projects projects={content.projects} sync={sync} />}
            {active === "skills" && <Skills content={content} initialGroup={skillGroup} />}
            {active === "contact" && <Contact content={content} />}
          </div>
          <footer className="panel-footer">
            <span>Made with curiosity & a cup of tea.</span>
            <span>
              {profile.location.split(",")[0]} <span className="tiny-star">✳</span>
            </span>
          </footer>
        </main>
      </div>
      <footer className="site-footer">
        <span>
          © {new Date().getFullYear()} {profile.name}
        </span>
        {motion && (
          <button className="replay-intro" type="button" onClick={() => setIntro("waiting")}>
            Replay Krish’s greeting <Play size={13} />
          </button>
        )}
      </footer>
    </div>
  );
}
function ContactLine({
  icon: Icon,
  title,
  value,
  href,
}: {
  icon: typeof Mail;
  title: string;
  value: string;
  href?: string;
}) {
  return (
    <div className="contact-line">
      <span className="icon-tile">
        <Icon size={17} />
      </span>
      <div>
        <span className="micro-label">{title}</span>
        {href ? (
          <a href={href} title={value}>
            {value}
          </a>
        ) : (
          <p>{value}</p>
        )}
      </div>
    </div>
  );
}
function About({
  content,
  available,
  navigate,
}: {
  content: Content;
  available: boolean;
  navigate: (section: SectionId, group?: string) => void;
}) {
  const enabled = (id: SectionId) =>
    content.sections.some((section) => section.id === id && section.enabled);
  return (
    <>
      <div className="intro-copy">
        <p className="lead">{content.profile.intro}</p>
        {content.profile.bio.split("\n\n").map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>
      <LanguageExplorer
        content={content}
        available={available}
        onAll={enabled("skills") ? () => navigate("skills") : undefined}
      />
      <div className="section-label">
        <h3>What I build</h3>
        <span>01 / FOCUS AREAS</span>
      </div>
      <div className="service-grid">
        {content.services.map((service, index) => {
          const group = serviceGroups.get(service.id);
          const tools = content.technologies.filter((t) => group?.includes(t.group));
          const Icon = serviceIcons[index % serviceIcons.length];
          return (
            <article className="service-card" key={service.id}>
              <span className="service-icon">
                <Icon size={24} strokeWidth={1.4} />
              </span>
              <div>
                <h4>{service.title}</h4>
                <p>{service.body}</p>
                {enabled("skills") && tools.length > 0 && (
                  <button
                    className="tool-link"
                    onClick={() => navigate("skills", service.id)}
                    aria-label={"Explore " + service.title}
                  >
                    {tools.slice(0, 3).map((tool) => (
                      <TechIcon key={tool.id} slug={tool.icon} color={tool.color} size={16} />
                    ))}
                    <span>Explore tools</span>
                    <ArrowRight size={14} />
                  </button>
                )}
              </div>
              <span className="card-index">0{index + 1}</span>
            </article>
          );
        })}
      </div>
      {enabled("projects") && (
        <div className="project-callout">
          <div>
            <p className="eyebrow">Public work on GitHub</p>
            <h3>Explore my projects</h3>
          </div>
          <button
            className="circle-arrow"
            onClick={() => navigate("projects")}
            aria-label="Explore my projects"
          >
            <ArrowUpRight size={25} />
          </button>
          <div className="callout-lines" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </div>
      )}
      <div className="section-label">
        <h3>Beyond the code</h3>
        <span>02 / INTERESTS</span>
      </div>
      <div className="facts-grid">
        {content.facts.map((fact, index) => {
          const Icon = factIcons[index % factIcons.length];
          return (
            <article className="fact-card" key={fact.id}>
              <Icon size={20} strokeWidth={1.4} />
              <h4>{fact.title}</h4>
              <p>{fact.body}</p>
            </article>
          );
        })}
      </div>
      <div className="interests">
        {content.interests.map((interest) => (
          <span key={interest}>{interest}</span>
        ))}
      </div>
    </>
  );
}
function Timeline({ entries }: { entries: Entry[] }) {
  return (
    <ol className="timeline">
      {entries.map((entry) => (
        <li key={entry.id}>
          <span className="timeline-marker" />
          <span className="timeline-period">{entry.period}</span>
          <h4>{entry.title}</h4>
          <p className="timeline-subtitle">{entry.subtitle}</p>
          <p className="preserve-lines">{entry.body}</p>
          {entry.url && (
            <a className="text-link" href={entry.url} target="_blank" rel="noreferrer">
              Explore the project
              <ArrowUpRight size={15} />
            </a>
          )}
        </li>
      ))}
    </ol>
  );
}
function Academics({ content }: { content: Content }) {
  return (
    <>
      <div className="section-label">
        <h3>
          <BookOpen size={20} />
          Education
        </h3>
        <span>THE FOUNDATIONS</span>
      </div>
      <Timeline entries={content.education} />
      <div className="section-label">
        <h3>
          <Trophy size={20} />
          Achievements
        </h3>
        <span>THE MILESTONES</span>
      </div>
      <Timeline entries={content.achievements} />
    </>
  );
}
function Projects({
  projects,
  sync,
}: {
  projects: Project[];
  sync: { available: boolean; syncedAt: string | null };
}) {
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Project | null>(null);
  const categories = ["All", ...new Set(projects.map((project) => project.category))];
  const visible = projects.filter(
    (project) =>
      (filter === "All" || project.category === filter) &&
      `${project.title} ${project.description} ${project.tags.join(" ")}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <>
      <div className="projects-toolbar">
        <div className="repo-status">
          <Github size={15} />
          <span>
            {sync.available
              ? `${projects.length} projects · From GitHub`
              : "GitHub projects temporarily unavailable"}
          </span>
        </div>
        <label className="search-input">
          <Search size={15} />
          <input
            aria-label="Search projects"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a project…"
          />
        </label>
      </div>
      <div className="filter-tabs" aria-label="Project categories">
        {categories.map((category) => (
          <button
            className={filter === category ? "active" : ""}
            aria-pressed={filter === category}
            onClick={() => setFilter(category)}
            key={category}
          >
            {category}
          </button>
        ))}
      </div>
      <div className="projects-grid">
        {visible.map((project) => (
          <article className="project-card" key={project.id}>
            <button
              className="project-image"
              onClick={() => setSelected(project)}
              aria-label={`View ${project.title}`}
            >
              <div className="project-placeholder">
                <Code2 size={38} strokeWidth={1} />
                <span>{project.title}</span>
              </div>
              {project.image && (
                <img
                  src={project.image}
                  alt={`${project.title} screenshot`}
                  loading="lazy"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              )}
              <span className="project-open">
                <ArrowUpRight size={20} />
              </span>
              {project.featured && (
                <span className="featured-badge">
                  <Star size={10} fill="currentColor" />
                  Featured
                </span>
              )}
            </button>
            <div className="project-body">
              <div className="project-category">
                {project.category}
                {Boolean(project.stars) && (
                  <span>
                    <Star size={11} />
                    {project.stars}
                  </span>
                )}
              </div>
              <button className="project-title" onClick={() => setSelected(project)}>
                {project.title}
                <ArrowUpRight size={16} />
              </button>
              <p>{project.description}</p>
              <div className="project-tags">
                {project.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
      {!visible.length && (
        <div className="empty-state">
          <Search size={27} />
          <h3>
            {!sync.available
              ? "Projects are temporarily unavailable."
              : !projects.length
                ? "No public projects yet."
                : "No projects found."}
          </h3>
          <p>
            {!sync.available
              ? "Please check back shortly, or visit my GitHub profile."
              : "Try another name, technology, or category."}
          </p>
          {!sync.available && (
            <a
              className="text-link"
              href="https://github.com/uselessbruh-stack"
              target="_blank"
              rel="noreferrer"
            >
              Visit GitHub
              <ArrowUpRight size={15} />
            </a>
          )}
          <button
            className="text-link"
            onClick={() => {
              setQuery("");
              setFilter("All");
            }}
          >
            Clear filters
            <ArrowRight size={15} />
          </button>
        </div>
      )}
      {selected && <ProjectDialog project={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
function ProjectDialog({ project, onClose }: { project: Project; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const images = project.images?.length ? project.images : project.image ? [project.image] : [];
  const [selectedImage, setSelectedImage] = useState(0);
  useEffect(() => {
    const dialog = ref.current!;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    return () => {
      document.body.style.overflow = original;
      dialog.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="project-dialog"
      aria-label={project.title}
      onKeyDown={(event) => {
        if (images.length > 1 && ["ArrowLeft", "ArrowRight"].includes(event.key)) {
          event.preventDefault();
          setSelectedImage(
            (selectedImage + (event.key === "ArrowLeft" ? -1 : 1) + images.length) % images.length,
          );
        }
      }}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === ref.current) {
          const rect = ref.current.getBoundingClientRect();
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          )
            onClose();
        }
      }}
    >
      <button className="dialog-close" onClick={onClose} aria-label="Close project">
        <X size={20} />
      </button>
      {images.length > 0 && (
        <div className="project-gallery">
          <img
            className="dialog-image"
            src={images[selectedImage]}
            alt={`${project.title} screenshot ${selectedImage + 1} of ${images.length}`}
          />
          {images.length > 1 && (
            <>
              <div className="gallery-controls">
                <button
                  aria-label="Previous screenshot"
                  onClick={() =>
                    setSelectedImage((selectedImage + images.length - 1) % images.length)
                  }
                >
                  <ChevronLeft size={18} />
                </button>
                <span aria-live="polite">
                  {selectedImage + 1} / {images.length}
                </span>
                <button
                  aria-label="Next screenshot"
                  onClick={() => setSelectedImage((selectedImage + 1) % images.length)}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
              <div className="gallery-thumbnails" aria-label="Project screenshots">
                {images.map((image, index) => (
                  <button
                    key={image}
                    onClick={() => setSelectedImage(index)}
                    aria-label={`Show screenshot ${index + 1}`}
                    aria-pressed={index === selectedImage}
                  >
                    <img src={image} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
      <div className="dialog-body">
        <p className="eyebrow">{project.category}</p>
        <h2>{project.title}</h2>
        <p className="preserve-lines">{project.description}</p>
        <div className="project-tags">
          {project.tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
        <div className="dialog-actions">
          {project.sourceUrl && (
            <a className="button primary" href={project.sourceUrl} target="_blank" rel="noreferrer">
              <Github size={16} />
              Source code
              <ArrowUpRight size={15} />
            </a>
          )}
          {project.url && (
            <a className="button" href={project.url} target="_blank" rel="noreferrer">
              <ExternalLink size={15} />
              Visit project
            </a>
          )}
        </div>
      </div>
    </dialog>
  );
}
function Skills({ content, initialGroup }: { content: Content; initialGroup: string }) {
  const [query, setQuery] = useState("");
  const [experience, setExperience] = useState("all");
  const [category, setCategory] = useState(initialGroup);
  const categories = [...new Set(content.technologies.map((technology) => technology.group))];
  const visible = content.technologies.filter(
    (technology) =>
      (category === "all" ||
        technology.group === category ||
        serviceGroups.get(category)?.includes(technology.group)) &&
      (experience === "all" || technology.experience === experience) &&
      (technology.name + " " + technology.group + " " + (technology.description || ""))
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const groups = categories.filter((group) =>
    visible.some((technology) => technology.group === group),
  );
  const statusLabels = { "hands-on": "Hands-on", familiar: "Familiar", exploring: "Exploring" };
  return (
    <>
      <div className="skills-overview">
        <div>
          <strong>
            {
              content.technologies.filter((technology) => technology.experience === "hands-on")
                .length
            }
          </strong>
          <span>Hands-on skills & tools</span>
        </div>
        <div>
          <strong>
            {
              content.technologies.filter(
                (technology) =>
                  technology.group === "Programming languages" &&
                  technology.experience === "hands-on",
              ).length
            }
          </strong>
          <span>Core languages</span>
        </div>
        <div>
          <strong>
            {
              content.technologies.filter((technology) => technology.experience === "exploring")
                .length
            }
          </strong>
          <span>Currently exploring</span>
        </div>
      </div>
      <div className="skills-toolbar">
        <label className="search-input">
          <Search size={15} />
          <input
            aria-label="Search skills and tools"
            value={query}
            placeholder="Search languages, tools, or concepts…"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div className="filter-tabs" aria-label="Skill experience">
          {[
            ["all", "All skills"],
            ["hands-on", "Hands-on"],
            ["familiar", "Familiar"],
            ["exploring", "Exploring"],
          ].map(([id, label]) => (
            <button
              key={id}
              className={experience === id ? "active" : ""}
              aria-pressed={experience === id}
              onClick={() => setExperience(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="skill-categories" aria-label="Skill categories">
        <button aria-pressed={category === "all"} onClick={() => setCategory("all")}>
          All categories
        </button>
        {serviceGroups.get(initialGroup) && (
          <button
            aria-pressed={category === initialGroup}
            onClick={() => setCategory(initialGroup)}
          >
            {content.services.find((service) => service.id === initialGroup)?.title}
          </button>
        )}
        {categories.map((group) => (
          <button key={group} aria-pressed={category === group} onClick={() => setCategory(group)}>
            {group}
          </button>
        ))}
      </div>
      {groups.map((group) => (
        <section key={group} className="skills-group">
          <div className="section-label">
            <h3>{group}</h3>
            <span>
              {visible.filter((technology) => technology.group === group).length} / TOOLBOX
            </span>
          </div>
          <div className="skills-grid">
            {visible
              .filter((technology) => technology.group === group)
              .map((technology) => (
                <article
                  className="skill-card inventory-skill"
                  style={{ "--ink": technology.color } as CSSProperties}
                  data-experience={technology.experience}
                  key={technology.id}
                >
                  {technology.logo ? (
                    <img src={technology.logo} alt="" width="27" height="27" loading="lazy" />
                  ) : (
                    <TechIcon slug={technology.icon} color={technology.color} size={27} />
                  )}
                  <div className="skill-details">
                    <h4>{technology.name}</h4>
                    {technology.description && <p>{technology.description}</p>}
                    <span className="experience-badge" data-experience={technology.experience}>
                      {statusLabels[technology.experience]}
                    </span>
                    {technology.level !== undefined && (
                      <div className="optional-proficiency">
                        <div
                          className="skill-meter"
                          role="meter"
                          aria-label={technology.name + " self-assessed familiarity"}
                          aria-valuenow={technology.level}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <span
                            style={{ width: technology.level + "%", background: technology.color }}
                          />
                        </div>
                        <span className="skill-level">{technology.level}%</span>
                      </div>
                    )}
                  </div>
                </article>
              ))}
          </div>
        </section>
      ))}
      {!visible.length && (
        <div className="empty-state">
          <Search size={25} />
          <h3>No matching skills.</h3>
          <button
            className="text-link"
            onClick={() => {
              setQuery("");
              setCategory("all");
              setExperience("all");
            }}
          >
            Clear filters
            <ArrowRight size={15} />
          </button>
        </div>
      )}
      <p className="skills-note">
        Hands-on reflects projects and coursework. Familiar reflects conceptual knowledge. Exploring
        reflects research and preparation.
      </p>
    </>
  );
}
function Contact({ content }: { content: Content }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setBusy(true);
    setResult(null);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(20000),
      });
      const body = await response.json();
      if (!response.ok || body.ok !== true)
        throw new Error(body.error || "Delivery could not be confirmed.");
      setResult({ ok: true, message: "Message sent. Thanks for reaching out!" });
      form.reset();
    } catch (error) {
      setResult({
        ok: false,
        message:
          error instanceof Error && error.name === "Error"
            ? error.message
            : "Delivery could not be confirmed. Your message is still here.",
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section className="contact-map" aria-label="Location">
        <iframe
          title="Ramamurthy Nagar, Bengaluru on Google Maps"
          src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d31122.35001253268!2d77.65385881523158!3d13.01631344614527!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bae1121d646a235%3A0xbf0eec5468808a4f!2sRamamurthy%20Nagar%2C%20Bengaluru%2C%20Karnataka!5e0!3m2!1sen!2sin!4v1723986600000!5m2!1sen!2sin"
          loading="lazy"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
        />
        <div className="contact-banner">
          <div className="contact-globe">
            <MapPin size={29} strokeWidth={1.3} />
          </div>
          <div>
            <span className="micro-label">Currently in</span>
            <h3>{content.profile.location}</h3>
            <a className="text-link" href={`mailto:${content.profile.email}`}>
              {content.profile.email}
              <ArrowUpRight size={15} />
            </a>
          </div>
          <a
            className="map-link"
            target="_blank"
            rel="noreferrer"
            href="https://www.google.com/maps/search/?api=1&query=Ramamurthy+Nagar+Bengaluru+Karnataka"
          >
            Open in Maps
            <ArrowUpRight size={15} />
          </a>
        </div>
      </section>
      <div className="section-label">
        <h3>Drop me a message</h3>
        <span>EMAIL</span>
      </div>
      <form
        className="contact-form"
        onSubmit={submit}
        aria-busy={busy}
        onInput={() => setResult(null)}
      >
        <div className="form-row">
          <label>
            Your name
            <input
              readOnly={busy}
              required
              name="name"
              placeholder="Your full name"
              minLength={2}
              maxLength={100}
              autoComplete="name"
            />
          </label>
          <label>
            Email address
            <input
              readOnly={busy}
              required
              name="email"
              type="email"
              placeholder="you@example.com"
              maxLength={200}
              autoComplete="email"
            />
          </label>
        </div>
        <label>
          Your message
          <textarea
            readOnly={busy}
            required
            name="message"
            placeholder="Tell me what you’re thinking…"
            minLength={10}
            maxLength={5000}
            rows={6}
          />
        </label>
        <div className="honeypot" aria-hidden="true">
          <label>
            Website
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <div className="form-footer">
          <p>I’ll get back to you as soon as I can.</p>
          <button className="button primary" disabled={busy}>
            {busy ? <LoaderCircle className="spin" size={16} /> : <Send size={16} />}
            {busy ? "Sending…" : "Send message"}
          </button>
        </div>
        {result && (
          <p className={`form-result ${result.ok ? "success" : "error"}`} role="status">
            {result.ok && <Check size={16} />}
            {result.message}
            {!result.ok && <a href={`mailto:${content.profile.email}`}>Email me directly</a>}
          </p>
        )}
      </form>
    </>
  );
}
