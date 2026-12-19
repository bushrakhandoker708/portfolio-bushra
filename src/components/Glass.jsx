import { glass } from "../data/glass";

/** A project’s world from the homepage, still in its bubble. Decorative: the words beside it name it. */
export default function Glass({ of, sizes = "15rem", eager = false, ...rest }) {
  const g = glass[of];
  if (!g) return null;
  return <img {...rest} className={`glass ${rest.className ?? ""}`} src={g.sm} srcSet={`${g.sm} 520w, ${g.lg} 960w`} sizes={sizes} alt="" width="960" height="960" loading={eager ? "eager" : "lazy"} decoding="async" />;
}
