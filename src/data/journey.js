/*
 * The journey map. Every item is already stated elsewhere on the site
 * (achievements, education, projects, archive, credentials). Links mean a shared theme, not
 * that one thing caused another.
 */
export const strands = [
  { id: "maths", label: "Mathematics and science", accent: "gold" },
  { id: "computing", label: "Computing and AI", accent: "sky" },
  { id: "making", label: "Art and making", accent: "rose" },
];
// `col` places an item from left to right in time.
export const stops = [
  { id: "paint", strand: "making", col: 0, when: "2017", label: "Painting", text: "Acrylic first, then watercolour. The earliest piece in the collection, Floral Genesis, is from 2017.", to: "/archive" },
  { id: "bdmo", strand: "maths", col: 1, when: "2020", label: "Mathematical Olympiad", text: "Regional round winner and national round participant in the Bangladesh Mathematical Olympiad.", to: "/about#achievements" },
  { id: "gusto", strand: "computing", col: 2, when: "2022", label: "Gusto", text: "Led the school team behind a face-recognition assistant. Best Project at the MCSK Interhouse Science Fair.", to: "/about#achievements" },
  { id: "physics", strand: "maths", col: 3, when: "2023", label: "Physics Olympiad", text: "First in the Jessore regional round of the Bangladesh Physics Olympiad, then the national round.", to: "/about#achievements" },
  { id: "blender", strand: "making", col: 3, when: "2023", label: "Blender", text: "Modelled a spacecraft and a product scene in Blender.", to: "/archive" },
  { id: "iymc", strand: "maths", col: 4, when: "2024", label: "Youth Math Challenge", text: "Qualification round winner in the International Youth Math Challenge.", to: "/about#achievements" },
  { id: "models", strand: "making", col: 4, when: "2024", label: "Paper and clay models", text: "Structures in bamboo, pins, folded paper and clay.", to: "/archive" },
  { id: "study", strand: "computing", col: 5, when: "2025", label: "StudyBuddy", text: "Study tools with a grapher for functions and surfaces: mathematics I could turn around on a screen.", to: "/projects/studybuddy" },
  { id: "swansea", strand: "computing", col: 6, when: "2026", label: "Swansea University", text: "Final year of Computer Science with Cyber Security and Artificial Intelligence. Wine classification, diffusion denoising and the HEXALOCK team project.", to: "/research" },
  { id: "site", strand: "making", col: 6, when: "2026", label: "The bubble universe", text: "The scene on the homepage: physics, light and colour in one small world.", to: "/" },
  { id: "relevia", strand: "computing", col: 7, when: "Since November 2026", mapWhen: "Since Nov 2026", label: "Relevia", text: "An app with a small language model in the browser, and the questions it raised about prompts, safety rules and speed.", to: "/research/relevia" },
  { id: "badge", strand: "computing", col: 8, when: "19 December 2026", mapWhen: "Dec 2026", label: "Machine Learning Achievement, Inria", short: "Inria badge", text: "Earned an assessed Open Badge in Machine Learning in Python with scikit-learn through FUN MOOC, completing approximately 36 hours of training in predictive modelling and model evaluation.", to: "/overview#inria-scikit-learn", credential: "inria-scikit-learn" },
];
export const links = [
  ["bdmo", "physics"], ["physics", "iymc"], ["iymc", "study"], ["gusto", "study"], ["study", "swansea"],
  ["swansea", "relevia"], ["relevia", "badge"], ["study", "site"], ["paint", "blender"], ["blender", "models"], ["models", "site"],
];
export const hope = { when: "Next", label: "A master’s in machine learning", text: "Planned. I want to study experimental design, uncertainty and efficient inference." };
