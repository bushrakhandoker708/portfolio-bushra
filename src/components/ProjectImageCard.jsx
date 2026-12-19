import { useEffect, useState } from "react";
import { Link } from "./transition";
import { m } from "framer-motion";
import { useMediaDepth } from "./MediaMotion";

const TONES = { "relevia-app": "teal", studybuddy: "lavender", bushal: "gold" };
const MotionLink = m.create(Link);

/** One link per project: reveal on hover/focus, keep the summary visible on touch. */
export default function ProjectImageCard({ project, headingLevel = 3 }) {
  const [dismissed, setDismissed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const { reset, ...depth } = useMediaDepth({ disabled: dismissed });
  const Heading = `h${headingLevel}`;

  useEffect(() => {
    if (!hovered) return undefined;
    const dismiss = (event) => {
      if (event.key === "Escape") setDismissed(true);
    };
    window.addEventListener("keydown", dismiss);
    return () => window.removeEventListener("keydown", dismiss);
  }, [hovered]);

  return (
    <MotionLink
      {...depth}
      to={`/projects/${project.slug}`}
      className="project-image-card media-depth"
      data-tone={TONES[project.slug] ?? "teal"}
      data-dismissed={dismissed}
      onKeyDown={(event) => {
        if (event.key === "Escape") setDismissed(true);
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setDismissed(false);
      }}
      onBlur={() => {
        setDismissed(false);
        reset();
      }}
    >
      <div className="project-image-card__image">
        <img
          src={project.cover.src}
          alt=""
          width={project.cover.w}
          height={project.cover.h}
          loading="lazy"
          decoding="async"
        />
      </div>
      <div className="project-image-card__shade" aria-hidden="true" />
      <span className="media-depth__light" aria-hidden="true" />
      <div className="project-image-card__content">
        <p className="project-image-card__category">{project.kind.split(" · ")[0]}</p>
        <Heading className="project-image-card__title">{project.title}</Heading>
        <div className="project-image-card__details">
          <p className="project-image-card__description">{project.summary}</p>
          <p className="project-image-card__stack">{project.tech.slice(0, 3).join(" / ")}</p>
          <span className="project-image-card__cta">View project</span>
        </div>
      </div>
      <span className="project-image-card__hint">Explore project</span>
    </MotionLink>
  );
}
