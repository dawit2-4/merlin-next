/**
 * Application metadata and site configuration
 */
export const siteConfig = {
  name: "AdadiNEXT",
  description:
    "Next-generation learning platform that connects learners, parents, educators, and institutions with high-quality educational content, tools, and resources.",
  tagline: "Personalized Learning Platform",
  url: "http://localhost:3000",
  links: {
    github: "https://github.com",
    twitter: "https://x.com",
    facebook: "https://facebook.com",
    linkedin: "https://linkedin.com",
    youtube: "https://youtube.com",
  },
} as const;

export type SiteConfig = typeof siteConfig;
