import { z } from "zod";

const text = (max = 200) => z.string().trim().max(max);
const httpsUrl = z.union([
  z.literal(""),
  z
    .url()
    .max(2048)
    .refine((value) => {
      try {
        return new URL(value).protocol === "https:";
      } catch {
        return false;
      }
    }, "Use an HTTPS URL"),
]);
const imageUrl = z.union([
  httpsUrl,
  z
    .string()
    .regex(/^\/assets\/[a-zA-Z0-9._/-]+$/)
    .max(300),
]);
export const projectSchema = z.object({
  id: z
    .string()
    .regex(/^[a-zA-Z0-9_.-]+$/)
    .max(150),
  repo: text(200).default(""),
  title: text(120).min(1),
  description: text(3000),
  image: imageUrl.default(""),
  images: z.array(httpsUrl).max(24).optional(),
  category: text(80).min(1),
  tags: z.array(text(80)).max(200),
  languages: z.array(text(80)).max(150).optional(),
  url: httpsUrl,
  sourceUrl: httpsUrl,
  featured: z.boolean(),
  hidden: z.boolean(),
  order: z.number().int().min(0).max(10000),
  stars: z.number().int().nonnegative().optional(),
  language: text(60).optional(),
  updatedAt: text(80).optional(),
});
export const technologySchema = z.object({
  id: text(120).min(1),
  name: text(80).min(1),
  group: text(100).min(1),
  icon: text(80),
  logo: imageUrl,
  level: z.number().min(0).max(100).optional(),
  experience: z.enum(["hands-on", "familiar", "exploring"]).default("hands-on"),
  description: text(300).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});
export const entrySchema = z.object({
  id: text(100).min(1),
  title: text(200).min(1),
  subtitle: text(250),
  period: text(100),
  body: text(6000),
  url: httpsUrl,
});
export const contentSchema = z
  .object({
    profile: z.object({
      name: text(100).min(1),
      role: text(100).min(1),
      tagline: text(250),
      email: z.email().max(200),
      phone: text(40),
      birthday: text(80),
      location: text(200),
      avatar: imageUrl,
      github: httpsUrl,
      linkedin: httpsUrl,
      instagram: httpsUrl,
      intro: text(1000),
      bio: text(6000),
    }),
    sections: z
      .array(
        z.object({
          id: z.enum(["about", "academics", "projects", "skills", "contact"]),
          label: text(40).min(1),
          enabled: z.boolean(),
          eyebrow: text(100),
          title: text(150).min(1),
          description: text(400),
        }),
      )
      .length(5)
      .refine(
        (items) =>
          new Set(items.map((item) => item.id)).size === 5 && items.some((item) => item.enabled),
        "Keep unique sections and at least one visible section",
      ),
    services: z.array(entrySchema).max(30),
    facts: z.array(entrySchema).max(30),
    education: z.array(entrySchema).max(30),
    achievements: z.array(entrySchema).max(30),
    interests: z.array(text(60)).max(20),
    projects: z.array(projectSchema).max(1000),
    technologies: z.array(technologySchema).max(300),
    theme: z.object({
      accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      secondary: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      motion: z.boolean(),
      intensity: z.number().min(0.2).max(1),
    }),
  })
  .refine(
    (data) => new Set(data.projects.map((item) => item.id)).size === data.projects.length,
    "Project IDs must be unique",
  )
  .refine(
    (data) =>
      new Set(data.projects.filter((item) => item.repo).map((item) => item.repo.toLowerCase()))
        .size === data.projects.filter((item) => item.repo).length,
    "Repository names must be unique",
  )
  .refine(
    (data) =>
      data.projects.every(
        (item) => !item.repo || /^uselessbruh-stack\/[a-zA-Z0-9_.-]+$/i.test(item.repo),
      ),
    "Repositories must belong to uselessbruh-stack",
  );
export type Project = z.infer<typeof projectSchema>;
export type Technology = z.infer<typeof technologySchema>;
export type Entry = z.infer<typeof entrySchema>;
export type Content = z.infer<typeof contentSchema>;
export type SectionId = Content["sections"][number]["id"];
