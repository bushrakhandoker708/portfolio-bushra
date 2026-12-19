/** Whether this browser draws WebGL on a graphics processor. Drawing these scenes on the main processor would stall the whole machine. */
export function able() {
  if (!("WebGL2RenderingContext" in window)) return false;
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return Boolean(gl);
}
