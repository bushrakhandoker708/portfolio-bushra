/*
 * The rules of src/services/chatStorage.js in the application, on made-up messages. Nothing here
 * touches the browser's storage: the state is a plain object that ends with the page.
 */
export const DAY = 86_400_000;
export const start = () => ({ now: 0, id: 1, rows: [], saving: false, sensitive: false, saved: [], note: "Nothing has been said yet." });
const fresh = (s) => ({ ...s, id: s.id + 1, rows: [], saving: false, sensitive: false });
const alive = (s, rows) => rows.filter((r) => r.at > s.now - DAY);
const store = (s) => (s.saving && !s.sensitive ? { ...s, saved: [...s.saved.filter((c) => c.id !== s.id), { id: s.id, rows: s.rows }] } : s);
const forget = (s) => ({ ...s, saved: s.saved.filter((c) => c.id !== s.id) });
export const expired = (s, copy) => !alive(s, copy.rows).length;

export const act = {
  say(s, text) { const n = store({ ...s, rows: alive(s, [...s.rows, { text, at: s.now }]) }); return { ...n, note: n.saving ? "Kept in this page and copied to this browser’s storage." : n.sensitive ? "Kept in this page only. Saving stays off for this chat." : "Kept in this page only." }; },
  private(s) { const n = forget({ ...s, rows: alive(s, [...s.rows, { text: "Something sensitive", at: s.now, hush: true }]), saving: false, sensitive: true }); return { ...n, note: s.saving ? "The rules recognised it. Saving is off for this chat and its saved copy is gone." : "The rules recognised it, so this chat can no longer be saved. Rules miss things, so this is not a guarantee." }; },
  save(s, on) {
    if (on && s.sensitive) return { ...s, note: "Not possible: this chat contains something sensitive." };
    if (on) return { ...store({ ...s, saving: true }), note: "Saving is on. The copy is not encrypted, and anyone using this browser can open it." };
    return { ...forget(s), saving: false, note: "Saving is off and the saved copy has been removed." };
  },
  reload(s) { return { ...fresh(s), note: s.rows.length ? (s.saving ? "The page forgot the chat. The saved copy waits until someone chooses to open it." : "The chat is gone. It was never saved.") : "A new, empty chat." }; },
  later(s) { const n = { ...s, now: s.now + DAY + 3_600_000 }; const kept = n.saved.length > 0; return { ...store({ ...n, rows: alive(n, n.rows) }), note: kept ? "Twenty-five hours on, the messages are too old to use. A saved copy is deleted when the app next looks at it." : "Twenty-five hours on, the messages have expired." }; },
  open(s) {
    const live = s.saved.filter((c) => !expired(s, c)); const copy = live.at(-1);
    if (!copy) return { ...s, saved: [], note: s.saved.length ? "The saved chat had expired, so it was deleted instead of opened." : "There is no saved chat to open." };
    const n = fresh(s); return { ...n, rows: alive(s, copy.rows), saved: live.filter((c) => c.id !== copy.id), note: "Opened in a new chat. The saved copy is deleted and saving starts switched off." };
  },
  erase(s) { return { ...fresh(s), saved: [], note: "All chats and saved copies are gone. The journal is separate and is not touched." }; },
};
