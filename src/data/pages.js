import { SITE_URL } from "./site";
import { profile } from "./profile";
import { relevia } from "./research";
import { projects } from "./projects";
import { experiments } from "./lab";
import { diffusion } from "./diffusion";
import { brfss } from "./brfss";

const person = {
  "@type": "Person",
  name: profile.name,
  url: SITE_URL,
  jobTitle: "Computer Science Undergraduate",
  affiliation: { "@type": "CollegeOrUniversity", name: "Swansea University" },
  address: { "@type": "PostalAddress", addressLocality: "Swansea", addressCountry: "GB" },
  sameAs: [profile.links.github, profile.links.linkedin, profile.links.scholar].filter(Boolean),
  knowsAbout: ["Machine learning", "Small language models", "Machine learning evaluation", "Efficient inference", "Reproducible experimentation"],
};

/**
 * Route metadata used by both the prerenderer (static <head>) and the client
 * (document title updates on navigation). Every prerendered route must be here.
 */
export const pages = {
  "/": {
    title: "Bushra Khandoker · Computer Science portfolio",
    description:
      "Computer Science undergraduate at Swansea University studying how machine learning models fail: research, interactive studies, software projects and academic CV.",
    jsonLd: { "@context": "https://schema.org", ...person },
  },
  "/research": {
    title: "Research · Bushra Khandoker",
    description: "Four studies in judging machine learning models: small language models, diffusion and attention, classification, and health survey prediction.",
  },
  "/thinking": {
    title: "How I think · Bushra Khandoker",
    description: "Three results that looked better than they were: attention and handwriting, accuracy and a minority class, and a positive average from a small pilot.",
  },
  "/research/relevia": {
    title: "Relevia: supportive dialogue with small language models · Bushra Khandoker",
    description: relevia.summary,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      name: relevia.title,
      abstract: relevia.summary,
      author: { "@type": "Person", name: profile.name, url: SITE_URL },
      creativeWorkStatus: "Ongoing",
      url: `${SITE_URL}/research/relevia`,
      isBasedOn: relevia.repos.research,
    },
  },
  "/research/diffusion": {
    title: "Does attention preserve handwriting? · Bushra Khandoker",
    description: diffusion.summary,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      name: diffusion.title,
      abstract: diffusion.summary,
      learningResourceType: "University coursework",
      isBasedOn: diffusion.repository,
      author: { "@type": "Person", name: profile.name, url: SITE_URL },
      url: `${SITE_URL}/research/diffusion`,
    },
  },
  "/projects/wayletter": {
    title: "WayLetter: an Android application for events and letters · Bushra Khandoker",
    description: "An Android application in Kotlin for discovering events, making plans and sending invitations as letters. How it is built, which rules protect it and how it was tested.",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "WayLetter",
      operatingSystem: "Android",
      applicationCategory: "LifestyleApplication",
      creativeWorkStatus: "University coursework, not released",
      author: { "@type": "Person", name: profile.name, url: SITE_URL },
      url: `${SITE_URL}/projects/wayletter`,
    },
  },
  "/projects/phycode": {
    title: "PhyCode — Machine Learning, Computational Physics and Interactive Algorithms | Bushra Khandoker",
    description: "Launch rockets with binary search, bring a lunar rover home with Dijkstra, and see how a small multilingual classifier was trained, tested and once rejected.",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "PhyCode",
      description: "An interactive computational physics platform for learning algorithms through experiments.",
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web browser",
      sameAs: ["https://phy-code.vercel.app/", "https://github.com/bushrakhandoker708/PhyCode"],
      author: { "@type": "Person", name: profile.name, url: SITE_URL },
      url: `${SITE_URL}/projects/phycode`,
      isAccessibleForFree: true,
    },
  },
  "/research/brfss": {
    title: "Comparing health survey models (in progress) · Bushra Khandoker",
    description: brfss.summary,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      name: brfss.title,
      abstract: brfss.summary,
      creativeWorkStatus: "Study design",
      author: { "@type": "Person", name: profile.name, url: SITE_URL },
      url: `${SITE_URL}/research/brfss`,
    },
  },
  "/overview": {
    title: "Academic overview · Bushra Khandoker",
    description: "One printable page: research, machine learning results, education, projects, skills with evidence and achievements.",
  },
  "/journey": {
    title: "Journey · Bushra Khandoker",
    description: "How mathematics competitions, art and computing connect, from 2017 to now.",
  },
  ...Object.fromEntries(
    experiments.map((e) => [
      `/projects/${e.slug}`,
      {
        title: `${e.short}: ${e.kind.toLowerCase()} · Bushra Khandoker`,
        description: e.summary,
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "CreativeWork",
          name: e.title,
          abstract: e.question,
          about: e.tags,
          dateModified: e.date,
          author: { "@type": "Person", name: profile.name, url: SITE_URL },
          isBasedOn: e.links[0]?.href,
          url: `${SITE_URL}/projects/${e.slug}`,
        },
      },
    ]),
  ),
  "/projects": {
    title: "Projects · Bushra Khandoker",
    description: "Software and machine learning projects: purpose, implementation, contribution and limitations, with screenshots and source repositories.",
  },
  ...Object.fromEntries(
    projects.map((p) => [
      `/projects/${p.slug}`,
      {
        title: `${p.title} · Bushra Khandoker`,
        description: p.summary,
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "SoftwareSourceCode",
          name: p.title,
          description: p.summary,
          codeRepository: p.links[0]?.href,
          author: { "@type": "Person", name: profile.name, url: SITE_URL },
        },
      },
    ]),
  ),
  "/about": {
    title: "About · Bushra Khandoker",
    description: "Education at Swansea University, research interests and selected achievements.",
  },
  "/contact": {
    title: "Contact · Bushra Khandoker",
    description: "Get in touch with Bushra Khandoker about research, postgraduate study and software projects.",
  },
  "/cv": {
    title: "Curriculum vitae · Bushra Khandoker",
    description: "Academic CV: education, research, projects and technical skills.",
  },
  "/archive": {
    title: "Art & making · Bushra Khandoker",
    description: "Acrylic and watercolour paintings, graphite drawings, architectural models, crafts and Blender renders by Bushra Khandoker.",
  },
};

export const NOT_FOUND = {
  title: "Page not found · Bushra Khandoker",
  description: "The page you were looking for does not exist.",
};

// Old routes from the previous site, permanently redirected.
export const redirects = {
  "/my-works": "/projects",
  "/my-story": "/about",
  "/ml-lab": "/projects",
  "/ml-lab/wine-quality": "/projects/wine-quality",
};

export const metaFor = (path) => pages[path] ?? NOT_FOUND;
