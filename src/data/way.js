/*
 * One way through the whole site, PhyCode first and then in the order of the bubbles on the homepage. Every page ends
 * with the step before and the step after it, so no page is the end of the road.
 */
export const WAY = [
  ["/projects/phycode", "PhyCode", "Algorithms you can launch, drive and question"],
  ["/research/relevia", "Relevia", "Judging a small language model"],
  ["/research/diffusion", "Diffusion", "What attention does to handwriting"],
  ["/projects/wine-quality", "The wine study", "Three classifiers and what accuracy hides"],
  ["/projects/hexalock", "HEXALOCK", "A parcel locker with six doors"],
  ["/projects/studybuddy", "StudyBuddy", "An equation you can walk around"],
  ["/projects/bushal", "Bushal", "Selling the last item only once"],
  ["/projects/wayletter", "WayLetter", "A city folded into a letter"],
  ["/archive", "Paint and clay", "Paintings and a chess set"],
  ["/journey", "My journey", "How mathematics, making and computing met"],
];
/* Pages beside the main way: a smaller way out, then where the page leads. */
const BESIDE = {
  "/research": ["/projects/phycode", "/research/relevia"], "/research/brfss": ["/research", "/projects/wine-quality"], "/projects": ["/projects/hexalock", "/projects/phycode"], "/projects/relevia-app": ["/research/relevia", "/projects/studybuddy"],
  "/overview": ["/cv", "/research"], "/cv": ["/overview", "/contact"], "/about": ["/thinking", "/journey"], "/thinking": ["/research", "/about"], "/contact": ["/about", "/projects"],
};
const OTHER = { "/research": ["Research", "Four studies, and what comes next"], "/projects": ["Projects", "Everything I have built"], "/overview": ["Academic overview", "The whole portfolio on one page"], "/cv": ["CV", "One page, also as a PDF"], "/about": ["About me", "Who I am"], "/thinking": ["How I think", "Looking past the average"], "/contact": ["Contact", "Write to me"] };
export const step = (to) => { const w = WAY.find((x) => x[0] === to); const [title, line] = w ? w.slice(1) : OTHER[to]; return { to, title, line }; };
/** The two steps to offer at the end of a page: [{ to, title, line, label }, …]. */
export function around(path) {
  const at = path.replace(/\/$/, ""); const i = WAY.findIndex((w) => w[0] === at);
  if (i >= 0) return [{ ...step(WAY[(i + WAY.length - 1) % WAY.length][0]), label: "Before this" }, { ...step(WAY[(i + 1) % WAY.length][0]), label: "Next" }];
  return (BESIDE[at] ?? ["/research", "/projects"]).map((to, i) => ({ ...step(to), label: i ? "Go on to" : "Also" }));
}
