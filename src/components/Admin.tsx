"use client";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type CSSProperties,
} from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  Check,
  Eye,
  Github,
  ImagePlus,
  KeyRound,
  Mail,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Palette,
  Plus,
  RefreshCw,
  Save,
  Settings2,
  ShieldCheck,
  Trash2,
  User,
  X,
} from "lucide-react";
import type { Content, Entry, Project, Technology } from "@/lib/schema";
import { contentSchema } from "@/lib/schema";
import { mergeProjects } from "@/lib/project-merge";
import TechIcon from "./TechIcon";

type Tab = "overview" | "profile" | "projects" | "technologies" | "sections" | "theme";
const tabs = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "profile", label: "Profile", icon: User },
  { id: "projects", label: "Projects", icon: Github },
  { id: "technologies", label: "Technologies", icon: Settings2 },
  { id: "sections", label: "Sections", icon: Eye },
  { id: "theme", label: "Theme", icon: Palette },
] as const;
class RequestError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
async function api(url: string, options?: RequestInit) {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options?.body ? { "Content-Type": "application/json" } : {}),
      ...options?.headers,
    },
    cache: "no-store",
  });
  const body = await response.json().catch(() => {
    throw new RequestError(
      "The service returned an unexpected response. Please try again.",
      response.status,
    );
  });
  if (!response.ok)
    throw new RequestError(body.error || "The request failed. Please try again.", response.status);
  return body;
}
export default function Admin({
  authenticated,
  configured,
}: {
  authenticated: boolean;
  configured: boolean;
}) {
  const [signedIn, setSignedIn] = useState(authenticated);
  const [content, setContent] = useState<Content | null>(null);
  const [revision, setRevision] = useState(0);
  const [tab, setTab] = useState<Tab>("overview");
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [storage, setStorage] = useState("");
  const [uploads, setUploads] = useState(false);
  const [syncedAt, setSyncedAt] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [loadKey, setLoadKey] = useState(0);
  useEffect(() => {
    if (!signedIn) return;
    const controller = new AbortController();
    api("/api/admin/content", { signal: controller.signal })
      .then((data) => {
        setContent(data.content);
        setRevision(data.revision);
        setStorage(data.storage);
        setUploads(data.uploads);
        setSyncedAt(data.sync.syncedAt);
        setDirty(false);
        if (!data.sync.available)
          setNotice({
            ok: false,
            text: "GitHub could not be verified. Projects are hidden until the connection returns; saved display preferences are retained.",
          });
        else if (data.sync.metadataWarnings)
          setNotice({
            ok: false,
            text: `Some details for ${data.sync.metadataWarnings} repositories could not be loaded. Add a GitHub token or refresh later.`,
          });
      })
      .catch((error) => {
        if (error.name === "AbortError") return;
        setNotice({ ok: false, text: error.message });
        if (error.status === 401) setSignedIn(false);
      });
    return () => controller.abort();
  }, [signedIn, loadKey]);
  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);
  function update(edit: (draft: Content) => void) {
    setContent((previous) => {
      if (!previous) return previous;
      const draft = structuredClone(previous);
      edit(draft);
      return draft;
    });
    setDirty(true);
    setNotice(null);
  }
  async function save() {
    if (!content) return;
    const parsed = contentSchema.safeParse(content);
    if (!parsed.success) {
      setNotice({
        ok: false,
        text: parsed.error.issues
          .slice(0, 3)
          .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
          .join("; "),
      });
      return;
    }
    setBusy("save");
    setNotice(null);
    try {
      const result = await api("/api/admin/content", {
        method: "PUT",
        body: JSON.stringify({ content: parsed.data, revision }),
      });
      setRevision(result.revision);
      setDirty(false);
      setNotice({ ok: true, text: "Saved. Your portfolio is up to date." });
    } catch (error) {
      setNotice({ ok: false, text: (error as Error).message });
    } finally {
      setBusy("");
    }
  }
  async function sync() {
    setBusy("sync");
    setNotice(null);
    try {
      const data = await api("/api/admin/sync", { method: "POST" });
      update((draft) => {
        draft.projects = mergeProjects(draft.projects, data.projects);
      });
      setSyncedAt(data.syncedAt);
      setNotice({
        ok: true,
        text: data.metadataWarnings
          ? `GitHub refreshed. Details for ${data.metadataWarnings} repositories are incomplete; check your token or retry later.`
          : "GitHub refreshed. Save to keep your display preferences.",
      });
    } catch (error) {
      setNotice({ ok: false, text: (error as Error).message });
    } finally {
      setBusy("");
    }
  }
  async function logout() {
    if (dirty && !window.confirm("Leave without saving your changes?")) return;
    setBusy("logout");
    try {
      await api("/api/auth/logout", { method: "POST" });
      setSignedIn(false);
      setContent(null);
      setDirty(false);
      setNotice(null);
    } catch (error) {
      setNotice({ ok: false, text: (error as Error).message });
    } finally {
      setBusy("");
    }
  }
  if (!signedIn)
    return (
      <Login
        configured={configured}
        onLogin={() => {
          setSignedIn(true);
          setNotice(null);
        }}
      />
    );
  const projectList =
    content?.projects.filter((project) =>
      `${project.title} ${project.repo}`.toLowerCase().includes(query.toLowerCase()),
    ) ?? [];
  const themeStyle = content
    ? ({
        "--accent": content.theme.accent,
        "--secondary": content.theme.secondary,
      } as CSSProperties)
    : undefined;
  return (
    <div className="admin-root" style={themeStyle}>
      <aside className="studio-sidebar">
        <Link href="/" className="studio-brand">
          <span className="studio-brand-mark">a.</span>
          <span>
            Portfolio Studio<small>YOUR SPACE TO CREATE</small>
          </span>
        </Link>
        <nav aria-label="Studio pages">
          {tabs.map((item) => (
            <button
              key={item.id}
              className={tab === item.id ? "active" : ""}
              onClick={() => setTab(item.id)}
              aria-current={tab === item.id ? "page" : undefined}
            >
              <item.icon size={18} />
              {item.label}
              {item.id === "projects" && <span>{content?.projects.length ?? "—"}</span>}
            </button>
          ))}
        </nav>
        <div className="studio-sidebar-bottom">
          <a href="/" target="_blank" rel="noreferrer">
            <ArrowUpRight size={16} />
            View portfolio
          </a>
          <button onClick={logout} disabled={Boolean(busy)}>
            <LogOut size={16} />
            Sign out
          </button>
          <p>
            <ShieldCheck size={14} />
            Private workspace
          </p>
        </div>
      </aside>
      <main className="studio-main">
        <div className="mobile-studio-actions">
          <a href="/" target="_blank" rel="noreferrer">
            <ArrowUpRight size={14} />
            View portfolio
          </a>
          <button onClick={logout} disabled={Boolean(busy)}>
            <LogOut size={14} />
            Sign out
          </button>
        </div>
        <header className="studio-header">
          <div>
            <p className="eyebrow">Your portfolio / {tab}</p>
            <h1>{tabs.find((item) => item.id === tab)?.label}</h1>
          </div>
          <div className="studio-header-actions">
            <span className={`save-state ${dirty ? "unsaved" : ""}`}>
              <span />
              {dirty ? "Unsaved changes" : "All changes saved"}
            </span>
            <button
              className="button primary"
              onClick={save}
              disabled={Boolean(busy) || !content || !dirty}
            >
              {busy === "save" ? <LoaderCircle className="spin" size={16} /> : <Save size={16} />}
              {busy === "save" ? "Saving…" : "Save changes"}
            </button>
          </div>
        </header>
        {notice && (
          <div className={`studio-notice ${notice.ok ? "success" : "error"}`} role="status">
            <span>
              {notice.ok && <Check size={16} />}
              {notice.text}
            </span>
            <button onClick={() => setNotice(null)} aria-label="Dismiss notification">
              <X size={16} />
            </button>
          </div>
        )}
        {!content ? (
          <div className="empty-state">
            {notice ? (
              <>
                <h2>Couldn’t load your workspace.</h2>
                <button
                  className="button"
                  onClick={() => {
                    setNotice(null);
                    setLoadKey((value) => value + 1);
                  }}
                >
                  Try again
                </button>
              </>
            ) : (
              <>
                <LoaderCircle className="spin" size={25} />
                <p>Loading your workspace…</p>
              </>
            )}
          </div>
        ) : (
          <fieldset className="studio-content" disabled={Boolean(busy)}>
            {tab === "overview" && (
              <>
                <div className="studio-welcome">
                  <div>
                    <p className="eyebrow">Make it yours</p>
                    <h2>Good to see you, {content.profile.name.split(" ")[0]}.</h2>
                    <p>A home for your work, your ideas, and what comes next.</p>
                    <button className="button" onClick={() => setTab("projects")}>
                      Manage projects
                      <ArrowUpRight size={16} />
                    </button>
                  </div>
                  <span className="welcome-art" aria-hidden="true">
                    ✳
                  </span>
                </div>
                <div className="studio-stats">
                  <Stat
                    label="Projects"
                    value={content.projects.filter((project) => !project.hidden).length}
                    detail={`${content.projects.filter((project) => project.featured).length} featured`}
                  />
                  <Stat
                    label="Technologies"
                    value={content.technologies.length}
                    detail={`${new Set(content.technologies.map((tech) => tech.group)).size} groups`}
                  />
                  <Stat
                    label="Visible sections"
                    value={content.sections.filter((section) => section.enabled).length}
                    detail="On your public portfolio"
                  />
                </div>
                <div className="studio-card">
                  <div className="editor-heading">
                    <h2>Connections</h2>
                    <span className="pill">SERVER SIDE</span>
                  </div>
                  <Connection
                    title="GitHub"
                    text="uselessbruh-stack · Public repositories · Refreshes every 5 minutes"
                    connected={Boolean(syncedAt)}
                  />
                  <Connection
                    title="Content storage"
                    text={
                      storage === "Firebase"
                        ? "Firebase connected. Content persists across deployments."
                        : "Local development storage. Connect Firebase before deploying."
                    }
                    connected={storage === "Firebase"}
                  />
                  <Connection
                    title="Cloudinary"
                    text={
                      uploads
                        ? "Image uploads are ready."
                        : "Add Cloudinary credentials to enable uploads. Image URLs also work."
                    }
                    connected={uploads}
                  />
                  <p className="studio-help">
                    {syncedAt
                      ? `Last GitHub refresh: ${new Date(syncedAt).toLocaleString()}`
                      : "Projects are shown only after GitHub verification. Refresh GitHub to try again."}
                  </p>
                </div>
              </>
            )}
            {tab === "profile" && (
              <div className="studio-card">
                <div className="editor-heading">
                  <h2>Your introduction</h2>
                  <User size={18} />
                </div>
                <div className="profile-editor-preview">
                  <img src={content.profile.avatar || "/assets/hero.png"} alt="Profile preview" />
                  <div>
                    <strong>{content.profile.name}</strong>
                    <p>{content.profile.role}</p>
                  </div>
                </div>
                <div className="editor-grid">
                  {(
                    [
                      "name",
                      "role",
                      "tagline",
                      "email",
                      "phone",
                      "birthday",
                      "location",
                      "github",
                      "linkedin",
                      "instagram",
                    ] as const
                  ).map((key) => (
                    <Field
                      key={key}
                      label={
                        key === "tagline"
                          ? "Short tagline"
                          : key.charAt(0).toUpperCase() + key.slice(1)
                      }
                      value={content.profile[key]}
                      onChange={(value) =>
                        update((draft) => {
                          draft.profile[key] = value;
                        })
                      }
                      type={key === "email" ? "email" : "text"}
                    />
                  ))}
                </div>
                <UploadField
                  label="Profile image"
                  value={content.profile.avatar}
                  onChange={(value) =>
                    update((draft) => {
                      draft.profile.avatar = value;
                    })
                  }
                />
                <Field
                  label="Opening paragraph"
                  value={content.profile.intro}
                  onChange={(value) =>
                    update((draft) => {
                      draft.profile.intro = value;
                    })
                  }
                  multiline
                />
                <Field
                  label="About you"
                  value={content.profile.bio}
                  onChange={(value) =>
                    update((draft) => {
                      draft.profile.bio = value;
                    })
                  }
                  multiline
                />
                <p className="studio-help">Separate paragraphs with an empty line.</p>
              </div>
            )}
            {tab === "projects" && (
              <>
                <div className="studio-toolbar">
                  <label className="studio-search">
                    <input
                      placeholder="Search your projects…"
                      aria-label="Search your projects"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                    />
                  </label>
                  <div>
                    <button className="button" onClick={sync}>
                      <RefreshCw size={15} />
                      Refresh GitHub
                    </button>
                  </div>
                </div>
                <p className="studio-help">
                  Only current public repositories from uselessbruh-stack appear here. Descriptions,
                  screenshots, languages, and detected frameworks come from GitHub. You can
                  customize titles, categories, ordering, featured status, and visibility.
                </p>
                {projectList.map((project) => (
                  <ProjectEditor
                    key={project.id}
                    project={project}
                    onChange={(value) =>
                      update((draft) => {
                        const index = draft.projects.findIndex((item) => item.id === value.id);
                        draft.projects[index] = value;
                      })
                    }
                    onDelete={() => {
                      if (project.repo) {
                        update((draft) => {
                          draft.projects.find((item) => item.id === project.id)!.hidden = true;
                        });
                      } else if (window.confirm(`Delete ${project.title}?`))
                        update((draft) => {
                          draft.projects = draft.projects.filter((item) => item.id !== project.id);
                        });
                    }}
                  />
                ))}
                {!projectList.length && (
                  <div className="empty-state">
                    <p>No projects match your search.</p>
                  </div>
                )}
              </>
            )}
            {tab === "technologies" && (
              <>
                <div className="studio-toolbar">
                  <p className="studio-help">
                    Manage languages, tools, usage context, and hands-on or exploration status.
                  </p>
                  <button
                    className="button primary"
                    onClick={() =>
                      update((draft) => {
                        draft.technologies.unshift({
                          id: crypto.randomUUID(),
                          name: "New technology",
                          experience: "hands-on",
                          icon: "react",
                          logo: "",
                          group: "My tools",
                          color: draft.theme.accent,
                        });
                      })
                    }
                  >
                    <Plus size={16} />
                    Add technology
                  </button>
                </div>
                {content.technologies.map((tech) => (
                  <TechnologyEditor
                    key={tech.id}
                    tech={tech}
                    onChange={(value) =>
                      update((draft) => {
                        draft.technologies[
                          draft.technologies.findIndex((item) => item.id === value.id)
                        ] = value;
                      })
                    }
                    onDelete={() => {
                      if (window.confirm(`Remove ${tech.name}?`))
                        update((draft) => {
                          draft.technologies = draft.technologies.filter(
                            (item) => item.id !== tech.id,
                          );
                        });
                    }}
                  />
                ))}
              </>
            )}
            {tab === "sections" && (
              <>
                <div className="studio-card">
                  <div className="editor-heading">
                    <h2>Navigation & visibility</h2>
                    <Eye size={18} />
                  </div>
                  {content.sections.map((section, index) => (
                    <div className="section-editor" key={section.id}>
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          checked={section.enabled}
                          onChange={(event) =>
                            update((draft) => {
                              draft.sections[index].enabled = event.target.checked;
                            })
                          }
                        />
                        <span className="micro-label">{section.id}</span>
                      </label>
                      <input
                        aria-label={`${section.id} navigation label`}
                        value={section.label}
                        onChange={(event) =>
                          update((draft) => {
                            draft.sections[index].label = event.target.value;
                          })
                        }
                      />
                      <button
                        className="icon-button"
                        disabled={index === 0}
                        aria-label={`Move ${section.label} up`}
                        onClick={() =>
                          update((draft) => {
                            [draft.sections[index - 1], draft.sections[index]] = [
                              draft.sections[index],
                              draft.sections[index - 1],
                            ];
                          })
                        }
                      >
                        <ArrowUp size={16} />
                      </button>
                      <button
                        className="icon-button"
                        disabled={index === content.sections.length - 1}
                        aria-label={`Move ${section.label} down`}
                        onClick={() =>
                          update((draft) => {
                            [draft.sections[index + 1], draft.sections[index]] = [
                              draft.sections[index],
                              draft.sections[index + 1],
                            ];
                          })
                        }
                      >
                        <ArrowDown size={16} />
                      </button>
                    </div>
                  ))}
                  {content.sections.map((section, index) => (
                    <details className="entry-editor" key={section.id}>
                      <summary>
                        {section.label} heading<span>+</span>
                      </summary>
                      <Field
                        label="Small heading"
                        value={section.eyebrow}
                        onChange={(value) =>
                          update((draft) => {
                            draft.sections[index].eyebrow = value;
                          })
                        }
                      />
                      <Field
                        label="Page title"
                        value={section.title}
                        onChange={(value) =>
                          update((draft) => {
                            draft.sections[index].title = value;
                          })
                        }
                      />
                      <Field
                        label="Description"
                        value={section.description}
                        onChange={(value) =>
                          update((draft) => {
                            draft.sections[index].description = value;
                          })
                        }
                        multiline
                      />
                    </details>
                  ))}
                  <p className="studio-help">
                    Keep at least one section visible. Reordering changes the public navigation.
                  </p>
                </div>
                {(["services", "facts", "education", "achievements"] as const).map((group) => (
                  <EntryEditor
                    key={group}
                    label={
                      {
                        services: "What I’m doing",
                        facts: "Beyond the code",
                        education: "Education",
                        achievements: "Achievements",
                      }[group]
                    }
                    entries={content[group]}
                    onChange={(value) =>
                      update((draft) => {
                        draft[group] = value;
                      })
                    }
                  />
                ))}
                <div className="studio-card">
                  <Field
                    label="Interests · comma separated"
                    value={content.interests.join(", ")}
                    onChange={(value) =>
                      update((draft) => {
                        draft.interests = value.split(",").map((interest) => interest.trimStart());
                      })
                    }
                  />
                </div>
              </>
            )}
            {tab === "theme" && (
              <div className="studio-card">
                <div className="editor-heading">
                  <h2>Set the atmosphere</h2>
                  <Palette size={18} />
                </div>
                <div
                  className="theme-preview"
                  style={{
                    background: `radial-gradient(ellipse at 75% 20%, ${content.theme.secondary}40, transparent 65%), radial-gradient(ellipse at 20% 80%, ${content.theme.accent}30, transparent 60%), #101219`,
                  }}
                >
                  <span
                    className="preview-orb"
                    style={{
                      background: `conic-gradient(from 40deg, ${content.theme.accent}, #202833, ${content.theme.secondary}, #23282f, ${content.theme.accent})`,
                    }}
                  />
                  <p className="eyebrow">Event Horizon</p>
                  <h3>Curiosity, turned into code.</h3>
                  <span className="pill" style={{ color: content.theme.accent }}>
                    Your next chapter
                  </span>
                </div>
                <div className="editor-grid">
                  <ColorField
                    label="Accent · accretion light"
                    value={content.theme.accent}
                    onChange={(value) =>
                      update((draft) => {
                        draft.theme.accent = value;
                      })
                    }
                  />
                  <ColorField
                    label="Secondary · ion glow"
                    value={content.theme.secondary}
                    onChange={(value) =>
                      update((draft) => {
                        draft.theme.secondary = value;
                      })
                    }
                  />
                </div>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={content.theme.motion}
                    onChange={(event) =>
                      update((draft) => {
                        draft.theme.motion = event.target.checked;
                      })
                    }
                  />
                  Animate background by default
                </label>
                <label className="field">
                  Background intensity · {Math.round(content.theme.intensity * 100)}%
                  <input
                    type="range"
                    min="0.2"
                    max="1"
                    step="0.05"
                    value={content.theme.intensity}
                    onChange={(event) =>
                      update((draft) => {
                        draft.theme.intensity = Number(event.target.value);
                      })
                    }
                  />
                </label>
                <p className="studio-help">
                  The rendered background reacts to mouse movement and page scrolling. Visitors can
                  pause it. Reduced motion preferences are respected automatically.
                </p>
              </div>
            )}
          </fieldset>
        )}
      </main>
    </div>
  );
}
function Login({ configured, onLogin }: { configured: boolean; onLogin: () => void }) {
  const [mode, setMode] = useState<"password" | "request-link" | "email-link">("password");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") !== "signIn") return;
    const oobCode = params.get("oobCode");
    window.history.replaceState(window.history.state, "", window.location.pathname);
    // Always ask for the destination email. Never trust an email from the URL.
    queueMicrotask(() => {
      if (oobCode) {
        setCode(oobCode);
        setMode("email-link");
      } else {
        setMode("request-link");
        setError("This link is incomplete. Request a new one.");
      }
    });
  }, []);

  function switchMode(next: "password" | "request-link") {
    setCode("");
    setError("");
    setSent(false);
    setMode(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !configured) return;
    const data = new FormData(event.currentTarget);
    const details =
      mode === "password"
        ? { password: data.get("password") }
        : mode === "email-link"
          ? { oobCode: code }
          : {};
    setBusy(true);
    setSent(false);
    setError("");
    try {
      await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ method: mode, email: data.get("email"), ...details }),
      });
      if (mode === "request-link") setSent(true);
      else onLogin();
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="studio-login">
      <Link className="login-back" href="/">
        <ArrowLeft size={16} />
        Back to portfolio
      </Link>
      <div className="login-card">
        <span className="login-symbol">
          <ShieldCheck size={27} strokeWidth={1.4} />
        </span>
        <p className="eyebrow">UB / Admin access</p>
        <h1>
          Portfolio Studio<span>.</span>
        </h1>
        <p>
          {mode === "email-link"
            ? "Confirm the email address that received your sign-in link."
            : mode === "request-link"
              ? "Get a one-time sign-in link in your inbox."
              : "Sign in with your Firebase account."}
        </p>
        {!configured && (
          <div className="setup-note">
            <strong>Firebase setup required</strong>
            <p>
              Run <code>npm run admin:setup</code> in the project folder to check your server
              settings. Restart the server after updating them.
            </p>
          </div>
        )}
        <div className="login-methods" role="group" aria-label="Sign-in method">
          <button
            type="button"
            disabled={busy}
            aria-pressed={mode === "password"}
            onClick={() => switchMode("password")}
          >
            <KeyRound size={15} />
            Password
          </button>
          <button
            type="button"
            disabled={busy}
            aria-pressed={mode !== "password"}
            onClick={() => {
              if (mode !== "email-link") switchMode("request-link");
            }}
          >
            <Mail size={15} />
            Email link
          </button>
        </div>
        <form method="post" onSubmit={submit}>
          <Field label="Email" name="email" type="email" autoComplete="username" required />
          {mode === "password" && (
            <Field
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          )}
          <button className="button primary" disabled={busy || !configured}>
            {busy ? <LoaderCircle className="spin" size={16} /> : <ArrowUpRight size={17} />}
            {mode === "request-link"
              ? busy
                ? "Sending link..."
                : "Send sign-in link"
              : busy
                ? "Signing in..."
                : mode === "email-link"
                  ? "Confirm and sign in"
                  : "Sign in"}
          </button>
          {mode === "email-link" && (
            <button
              className="login-retry"
              type="button"
              disabled={busy}
              onClick={() => switchMode("request-link")}
            >
              Request a new link
            </button>
          )}
          {sent && (
            <p className="form-result success" role="status">
              If your account is enabled, check your inbox. Open the link and enter the same email
              address.
            </p>
          )}
          {error && (
            <p className="form-result error" role="alert">
              {error}
            </p>
          )}
        </form>
        <div className="login-note">
          <ShieldCheck size={14} />
          Existing admin accounts only
        </div>
      </div>
    </main>
  );
}
function Field({
  label,
  value,
  onChange,
  multiline,
  ...rest
}: {
  label: string;
  value?: string;
  onChange?: (value: string) => void;
  multiline?: boolean;
  name?: string;
  type?: string;
  autoComplete?: string;
  defaultValue?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="field">
      {label}
      {multiline ? (
        <textarea
          rows={4}
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
          {...rest}
        />
      ) : (
        <input value={value} onChange={(event) => onChange?.(event.target.value)} {...rest} />
      )}
    </label>
  );
}
function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="field">
      {label}
      <div className="color-field">
        <input type="color" value={value} onChange={(event) => onChange(event.target.value)} />
        <span>{value.toUpperCase()}</span>
      </div>
    </label>
  );
}
function Stat({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <div className="studio-stat">
      <span className="micro-label">{label}</span>
      <strong>{value.toString().padStart(2, "0")}</strong>
      <p>{detail}</p>
    </div>
  );
}
function Connection({
  title,
  text,
  connected,
}: {
  title: string;
  text: string;
  connected: boolean;
}) {
  return (
    <div className="connection-row">
      <span className={`connection-indicator ${connected ? "connected" : ""}`} />
      <div>
        <strong>{title}</strong>
        <p>{text}</p>
      </div>
      <span className="pill">{connected ? "Connected" : "Setup needed"}</span>
    </div>
  );
}
function UploadField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const latestChange = useRef(onChange);
  useEffect(() => {
    latestChange.current = onChange;
  }, [onChange]);
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const signed = await api("/api/admin/upload", {
        method: "POST",
        body: JSON.stringify({ size: file.size, type: file.type }),
      });
      const data = new FormData();
      for (const [key, value] of Object.entries(signed.params)) data.append(key, String(value));
      data.append("api_key", signed.apiKey);
      data.append("signature", signed.signature);
      data.append("file", file);
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(signed.cloudName)}/image/upload`,
        { method: "POST", body: data, signal: AbortSignal.timeout(60000) },
      );
      const result = await response.json();
      if (!response.ok || !result.secure_url?.startsWith("https://res.cloudinary.com/"))
        throw new Error("Upload failed. Please check your Cloudinary settings and try again.");
      latestChange.current(result.secure_url);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="upload-field">
      <Field
        label={label}
        value={value}
        onChange={onChange}
        placeholder="HTTPS image URL or /assets/filename.png"
      />
      <label className={`upload-button button ${busy ? "disabled" : ""}`}>
        {busy ? <LoaderCircle className="spin" size={15} /> : <ImagePlus size={15} />}
        {busy ? "Uploading…" : "Upload image"}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
          disabled={busy}
          onChange={(event) => {
            upload(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </label>
      {error && (
        <p className="form-result error" role="status">
          {error}
        </p>
      )}
    </div>
  );
}
function EditorCard({
  title,
  subtitle,
  icon,
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <details className="studio-card editor-card">
      <summary>
        <span className="editor-summary-icon">{icon || <Github size={19} />}</span>
        <span>
          <strong>{title}</strong>
          {subtitle && <small>{subtitle}</small>}
        </span>
        <span className="editor-chevron">+</span>
      </summary>
      <div className="editor-details">{children}</div>
    </details>
  );
}
function ProjectEditor({
  project,
  onChange,
  onDelete,
}: {
  project: Project;
  onChange: (project: Project) => void;
  onDelete: () => void;
}) {
  const patch = (key: keyof Project, value: unknown) => onChange({ ...project, [key]: value });
  return (
    <EditorCard
      title={project.title}
      subtitle={
        project.repo + (project.hidden ? " · Hidden" : "") + (project.featured ? " · Featured" : "")
      }
      icon={project.image ? <img src={project.image} alt="" loading="lazy" /> : undefined}
    >
      <div className="editor-grid">
        <Field
          label="Display title"
          value={project.title}
          onChange={(value) => patch("title", value)}
        />
        <Field
          label="Category"
          value={project.category}
          onChange={(value) => patch("category", value)}
        />
        <label className="field">
          Display order
          <input
            type="number"
            min="0"
            max="10000"
            value={project.order}
            onChange={(event) => patch("order", Number(event.target.value))}
          />
        </label>
      </div>
      <div className="github-project-details">
        <p className="micro-label">Synced from GitHub</p>
        <a className="text-link" href={project.sourceUrl} target="_blank" rel="noreferrer">
          {project.repo}
          <ArrowUpRight size={14} />
        </a>
        <p className="preserve-lines">
          {project.description || "No repository description set on GitHub."}
        </p>
        <div className="project-tags">
          {project.tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
        {project.images?.length ? (
          <div className="repository-screenshots">
            {project.images.map((image, index) => (
              <a key={image} href={image} target="_blank" rel="noreferrer">
                <img
                  src={image}
                  alt={project.title + " screenshot " + (index + 1)}
                  loading="lazy"
                />
              </a>
            ))}
          </div>
        ) : (
          <p className="studio-help">
            No repository screenshot found. Add docs/screenshots/preview.png or reference a
            repository image in its README.
          </p>
        )}
        <p className="studio-help">
          Edit the repository About description and source files on GitHub, then refresh to update
          these fields.
        </p>
      </div>
      <div className="editor-bottom">
        <div className="checkboxes">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={project.featured}
              onChange={(event) => patch("featured", event.target.checked)}
            />
            Featured
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={project.hidden}
              onChange={(event) => patch("hidden", event.target.checked)}
            />
            Hidden
          </label>
        </div>
        <button className="button danger" onClick={onDelete}>
          <Trash2 size={14} />
          Hide project
        </button>
      </div>
    </EditorCard>
  );
}
function TechnologyEditor({
  tech,
  onChange,
  onDelete,
}: {
  tech: Technology;
  onChange: (tech: Technology) => void;
  onDelete: () => void;
}) {
  const patch = (key: keyof Technology, value: unknown) => onChange({ ...tech, [key]: value });
  return (
    <EditorCard
      title={tech.name || "New technology"}
      subtitle={`${tech.group} · ${tech.experience === "exploring" ? "Exploring" : tech.experience === "familiar" ? "Familiar" : "Hands-on"}`}
      icon={
        tech.logo ? (
          <img src={tech.logo} alt="" />
        ) : (
          <TechIcon slug={tech.icon} color={tech.color} />
        )
      }
    >
      <div className="editor-grid">
        <Field
          label="Technology name"
          value={tech.name}
          onChange={(value) => patch("name", value)}
        />
        <Field label="Group" value={tech.group} onChange={(value) => patch("group", value)} />
        <Field
          label="Icon name · e.g. react, python, docker"
          value={tech.icon}
          onChange={(value) => patch("icon", value)}
        />
        <ColorField
          label="Icon & meter color"
          value={tech.color}
          onChange={(value) => patch("color", value)}
        />
      </div>
      <UploadField
        label="Custom logo · overrides the icon"
        value={tech.logo}
        onChange={(value) => patch("logo", value)}
      />
      <div className="editor-grid">
        <label className="field">
          Experience
          <select
            value={tech.experience}
            onChange={(event) => patch("experience", event.target.value)}
          >
            <option value="hands-on">Hands-on · projects or coursework</option>
            <option value="familiar">Familiar · conceptual knowledge</option>
            <option value="exploring">Exploring · research and preparation</option>
          </select>
        </label>
        <Field
          label="Usage or context"
          value={tech.description || ""}
          onChange={(value) => patch("description", value)}
        />
      </div>
      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={tech.level !== undefined}
          onChange={(event) => patch("level", event.target.checked ? 50 : undefined)}
        />
        Show my own familiarity percentage
      </label>
      {tech.level !== undefined && (
        <label className="field">
          Self-assessed familiarity · {tech.level}%
          <input
            type="range"
            min="0"
            max="100"
            value={tech.level}
            onChange={(event) => patch("level", Number(event.target.value))}
          />
        </label>
      )}
      <button className="button danger" onClick={onDelete}>
        <Trash2 size={14} />
        Remove technology
      </button>
    </EditorCard>
  );
}
function EntryEditor({
  label,
  entries,
  onChange,
}: {
  label: string;
  entries: Entry[];
  onChange: (entries: Entry[]) => void;
}) {
  function patch(index: number, key: keyof Entry, value: string) {
    onChange(entries.map((entry, i) => (i === index ? { ...entry, [key]: value } : entry)));
  }
  return (
    <div className="studio-card">
      <div className="editor-heading">
        <h2>{label}</h2>
        <button
          className="button"
          onClick={() =>
            onChange([
              ...entries,
              {
                id: crypto.randomUUID(),
                title: "New item",
                subtitle: "",
                period: "",
                body: "",
                url: "",
              },
            ])
          }
        >
          <Plus size={15} />
          Add item
        </button>
      </div>
      {entries.map((entry, index) => (
        <details key={entry.id} className="entry-editor">
          <summary>
            {entry.title || "Untitled item"}
            <span>+</span>
          </summary>
          <div className="editor-grid">
            <Field
              label="Title"
              value={entry.title}
              onChange={(value) => patch(index, "title", value)}
            />
            <Field
              label="Subtitle"
              value={entry.subtitle}
              onChange={(value) => patch(index, "subtitle", value)}
            />
            <Field
              label="Period / date"
              value={entry.period}
              onChange={(value) => patch(index, "period", value)}
            />
            <Field
              label="Link · optional"
              value={entry.url}
              onChange={(value) => patch(index, "url", value)}
            />
          </div>
          <Field
            label="Description"
            value={entry.body}
            onChange={(value) => patch(index, "body", value)}
            multiline
          />
          <div className="editor-bottom">
            <div>
              <button
                className="icon-button"
                aria-label={`Move ${entry.title} up`}
                disabled={index === 0}
                onClick={() => {
                  const copy = [...entries];
                  [copy[index - 1], copy[index]] = [copy[index], copy[index - 1]];
                  onChange(copy);
                }}
              >
                <ArrowUp size={16} />
              </button>
              <button
                className="icon-button"
                aria-label={`Move ${entry.title} down`}
                disabled={index === entries.length - 1}
                onClick={() => {
                  const copy = [...entries];
                  [copy[index + 1], copy[index]] = [copy[index], copy[index + 1]];
                  onChange(copy);
                }}
              >
                <ArrowDown size={16} />
              </button>
            </div>
            <button
              className="button danger"
              onClick={() => {
                if (window.confirm(`Remove ${entry.title}?`))
                  onChange(entries.filter((item) => item.id !== entry.id));
              }}
            >
              <Trash2 size={14} />
              Remove
            </button>
          </div>
        </details>
      ))}
    </div>
  );
}
