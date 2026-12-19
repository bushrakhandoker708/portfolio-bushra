import manifest from "./manifest.json" with { type: "json" };

/*
 * The only way a number reaches the Relevia case study. `fact("run-hits-A")` gives the claim
 * as it was read from the source repositories; a name that is not in the manifest stops the build.
 */
const byId = new Map(manifest.claims.map((c) => [c.id, c]));
export const { claims, revisions } = manifest;
export const fact = (id) => { const c = byId.get(id); if (!c) throw new Error(`No evidence called “${id}”`); return c; };
export const value = (id) => fact(id).value;

const OWNER = "https://github.com/bushrakhandoker708";
/** A file in one of the two repositories, at the revision the evidence was read from. */
export const at = (repo, path) => `${OWNER}/${repo}/${/\.\w+$/.test(path) ? "blob" : "tree"}/${revisions[repo]}/${path}`;
export const home = (repo) => `${OWNER}/${repo}`;

/** Files that quote synthetic messages about self-harm in full. They are named on the page, not linked. */
export const QUIET = new Set(["results/safety/s3-v1/evaluation.json", "results/safety/perturbation-v1/evaluation.json", "results/safety/s2-v1/evaluation.json"]);
