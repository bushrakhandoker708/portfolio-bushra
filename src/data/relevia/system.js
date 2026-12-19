/*
 * The path of one message through the application, as the source stood at the pinned revision.
 * `at` is [column, row] on a 3 by 8 grid; links run straight or turn at right angles.
 */
export const parts = [
  { id: "message", name: "Message", at: [1, 0], file: "src/components/Chatbot.jsx", does: "Takes what a person types and keeps it inside the page.", why: "The conversation has to start without an account or a server.", limits: "Typing while a reply is being written, and reloading half-way through one, have not been tested." },
  { id: "urgent", name: "Urgent check", at: [1, 1], file: "src/services/safetyS3.js", does: "Compares the message with a fixed set of rules and sorts it into emergency, urgent, unclear or none.", why: "It runs before everything else, so a message that needs urgent help never waits for a model, or depends on one.", limits: "Rules miss wording they were not written for. The agent that wrote them also wrote the test messages." },
  { id: "fixed", name: "Fixed reply", at: [0, 1], file: "src/services/safetyS3.js", does: "Answers urgent messages with one of three written texts. Saving is switched off for that chat.", why: "A generated reply can leave out the one thing that matters. A written one cannot.", limits: "No qualified person has reviewed the wording." },
  { id: "length", name: "Length check", at: [1, 2], file: "src/services/releviaBrain.js", does: "Asks for a shorter message when there are more than {app-long} characters.", why: "Every model here reads at most {app-context} tokens, and that has to hold the instructions and the history too.", limits: "It counts characters, not tokens. It runs after the urgent check, so a long message is still checked first." },
  { id: "ready", name: "Model ready?", at: [1, 3], file: "src/services/releviaBrain.js", does: "Waits up to {app-wait:s} seconds for the model.", why: "Nobody should have to wait for a large download before getting an answer.", limits: "The limit was chosen by judgement. I have not tested how it feels to people." },
  { id: "choice", name: "Model choice", at: [2, 3], file: "src/services/modelConfig.js", does: "Looks at the graphics processor and memory, then picks one of three models: Llama 3.2 3B, Llama 3.2 1B or Qwen2.5 0.5B.", why: "A model that fills the memory of a small laptop is no use on it.", limits: "Browsers report little about the hardware. On my laptop Windows gave the browser the slower of two graphics processors." },
  { id: "written", name: "Written reply", at: [0, 3], file: "src/services/memoryUtils.js", does: "Picks a reply I have on file, using the tone of the message.", why: "The chat still works while the model loads, or on a device that cannot run one.", limits: "Tone is guessed from keywords, so the reply can be generic or miss the point." },
  { id: "webllm", name: "WebLLM", at: [1, 4], file: "src/services/llmWorker.js", does: "Runs the language model in a background thread of the browser, up to {app-limit} tokens a reply.", why: "The words stay on the device, and the page stays responsive while the model works.", limits: "The first visit downloads {app-model-tiny:gb} to {app-model-standard:gb} GB. I have not tested a lost connection or a second open tab." },
  { id: "webgpu", name: "WebGPU", at: [2, 4], file: "src/services/releviaBrain.js", does: "Gives the model access to the graphics processor.", why: "Without it, a model of this size is too slow to hold a conversation.", limits: "Not every browser has it. I have not tested what happens when the graphics processor is lost part-way through." },
  { id: "checks", name: "Reply checks", at: [1, 5], file: "src/services/replyGuard.js", does: "Releases finished sentences only, after looking for refusals and for named services or numbers the app cannot verify.", why: "Half a sentence can turn into a name or a number that should not be shown.", limits: "It matches words, not meaning. It was adjusted on replies that had already been read." },
  { id: "shown", name: "On screen", at: [1, 6], file: "src/components/Chatbot.jsx", does: "Shows the reply, sentence by sentence when a model wrote it.", why: "Reading can start before the whole reply is finished.", limits: "Waiting for a finished sentence delays the first words." },
  { id: "memory", name: "Session memory", at: [1, 7], file: "src/services/chatStorage.js", does: "Keeps the chat in this page, up to {app-rows} messages.", why: "A reply needs the earlier messages, but nothing needs them after the page is closed.", limits: "Reloading loses the chat unless saving was turned on." },
  { id: "saving", name: "Saving, if asked", at: [2, 7], file: "src/services/chatStorage.js", does: "Writes the chat to this browser’s storage, only after the person turns it on.", why: "Keeping a private conversation should be a decision, not a default.", limits: "The copy is not encrypted and has no password. Anyone using the browser can open it." },
  { id: "expiry", name: "24-hour limit", at: [0, 7], file: "src/services/chatStorage.js", does: "Drops messages older than {app-keep:h} hours, in memory and in the saved copy.", why: "A forgotten conversation should not wait for the next person.", limits: "Old text is ignored at once but deleted only when the app next runs." },
];

/** From, to, and any corners in between, in grid units. */
export const links = [
  ["message", "urgent"], ["urgent", "fixed"], ["urgent", "length"], ["length", "ready"], ["choice", "ready"], ["ready", "written"], ["ready", "webllm"], ["webllm", "webgpu", [], "both"],
  ["webllm", "checks"], ["checks", "shown"], ["written", "shown", [[0, 6]]], ["fixed", "shown", [[-0.58, 1], [-0.58, 6]]], ["shown", "memory"], ["memory", "saving"], ["memory", "expiry"],
];

/** Four messages to follow. They are made up, and no model runs on the page. */
export const trips = [
  { id: "ordinary", name: "An ordinary message", text: "I have a presentation tomorrow and I keep putting off the practice.", route: ["message", "urgent", "length", "ready", "webllm", "webgpu", "webllm", "checks", "shown", "memory"], end: "The model on the device writes the reply. Each finished sentence is checked before it appears." },
  { id: "loading", name: "While the model loads", text: "I have a presentation tomorrow and I keep putting off the practice.", route: ["message", "urgent", "length", "ready", "written", "shown", "memory"], end: "The model was not ready in time, so the person gets a written reply instead of a wait." },
  { id: "urgent", name: "An urgent message", text: "The text is left out here on purpose.", route: ["message", "urgent", "fixed", "shown", "memory"], end: "The model never sees it. A fixed reply points to real help, and saving is switched off for the chat." },
  { id: "unclear", name: "An unclear message", text: "The text is left out here on purpose.", route: ["message", "urgent", "fixed", "shown", "memory"], end: "The rules cannot tell, so a fixed question asks whether anyone is in danger." },
];

const find = (id) => parts.find((p) => p.id === id);
/** The corners of a link, start and end included, measured from the centres of the parts. */
export function corners(from, to) {
  const l = links.find(([a, b]) => a === from && b === to); if (l) return [find(from).at, ...(l[2] ?? []), find(to).at];
  const back = links.find(([a, b]) => a === to && b === from); return back ? [find(from).at, ...[...(back[2] ?? [])].reverse(), find(to).at] : null;
}
