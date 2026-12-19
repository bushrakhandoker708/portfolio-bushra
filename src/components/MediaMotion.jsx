import { useEffect, useRef, useState } from "react";
import { useMotionTemplate, useSpring } from "framer-motion";
import { useReveal } from "./useReveal";

const SPRING = { stiffness: 190, damping: 25, mass: 0.7 };
const POINTER_MOTION = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

/** Reveal for pictures and cards: neighbours in a row follow one another. */
export function MediaReveal({ as: Tag = "div", index = 0, children, className = "" }) {
  const ref = useReveal(index * 85);
  return <Tag ref={ref} data-reveal="" className={`media-reveal ${className}`}>{children}</Tag>;
}

/** Spring values update outside React; no animation loop runs while at rest. */
export function useMediaDepth({ max = 4, disabled = false } = {}) {
  const bounds = useRef(null);
  const [enabled, setEnabled] = useState(false);
  const rotateX = useSpring(0, SPRING);
  const rotateY = useSpring(0, SPRING);
  const lift = useSpring(0, SPRING);
  const lightX = useSpring(50, SPRING);
  const lightY = useSpring(30, SPRING);
  const imageX = useSpring(0, SPRING);
  const imageY = useSpring(0, SPRING);
  const shineX = useMotionTemplate`${lightX}%`;
  const shineY = useMotionTemplate`${lightY}%`;
  const shiftX = useMotionTemplate`${imageX}px`;
  const shiftY = useMotionTemplate`${imageY}px`;

  useEffect(() => {
    const query = window.matchMedia(POINTER_MOTION);
    const update = () => setEnabled(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (enabled && !disabled) return;
    // A preference change or Escape returns the surface to rest immediately.
    rotateX.jump(0);
    rotateY.jump(0);
    lift.jump(0);
    imageX.jump(0);
    imageY.jump(0);
    lightX.jump(50);
    lightY.jump(30);
    bounds.current = null;
  }, [enabled, disabled, rotateX, rotateY, lift, imageX, imageY, lightX, lightY]);

  const reset = () => {
    rotateX.set(0);
    rotateY.set(0);
    lift.set(0);
    imageX.set(0);
    imageY.set(0);
    lightX.set(50);
    lightY.set(30);
    bounds.current = null;
  };

  const move = (event) => {
    if (!enabled || disabled || event.pointerType !== "mouse") return;
    if (!bounds.current) {
      const rect = event.currentTarget.getBoundingClientRect();
      bounds.current = { left: rect.left + window.scrollX, top: rect.top + window.scrollY, width: rect.width, height: rect.height };
    }
    const rect = bounds.current;
    const x = Math.max(0, Math.min(1, (event.pageX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (event.pageY - rect.top) / rect.height));
    rotateX.set((0.5 - y) * max * 2);
    rotateY.set((x - 0.5) * max * 2);
    lift.set(-5);
    imageX.set((x - 0.5) * 7);
    imageY.set((y - 0.5) * 5);
    lightX.set(x * 100);
    lightY.set(y * 100);
  };

  return {
    style: { rotateX, rotateY, y: lift, transformPerspective: 1100, "--shine-x": shineX, "--shine-y": shineY, "--media-x": shiftX, "--media-y": shiftY },
    onPointerEnter: move,
    onPointerMove: move,
    onPointerLeave: reset,
    onPointerCancel: reset,
    reset,
  };
}
