import { GITHUB_USER } from "./site";

// Identity shown across the site. Every statement here must be verifiable
// (see docs/CONTENT_VERIFICATION.md). Empty strings are hidden by the UI.
export const profile = {
  name: "Bushra Khandoker",
  role: "Computer Science Undergraduate",
  affiliation: "Swansea University",
  location: "Swansea, United Kingdom",
  // The homepage opens with these two, in the owner's own words.
  statement: "I build intelligent systems and investigate how they behave.",
  summary:
    "I’m a Computer Science undergraduate at Swansea University, exploring machine learning, scientific experimentation and interactive software through mathematics, engineering and design.",
  email: "bushrakhandoker2@gmail.com",
  links: {
    github: `https://github.com/${GITHUB_USER}`,
    linkedin: "", // needs confirmation: add only if actively used
    scholar: "", // no publications yet; add when one exists
    cvPdf: "/cv/Bushra-Khandoker-CV.pdf",
  },
};

export const interests = ["Machine learning evaluation", "Small language models", "Efficient inference"];
