import { configureStore, createSlice } from "@reduxjs/toolkit";
import { seed } from "../data/seed.js";
const slice = createSlice({
  name: "demo",
  initialState: { data: null },
  reducers: {
    loaded: (s, a) => {
      s.data = a.payload;
    },
  },
});
export const store = configureStore({
  reducer: slice.reducer,
  middleware: (get) => get({ serializableCheck: false, immutableCheck: false }),
});
let connection;
function db() {
  if (!connection)
    connection = new Promise((resolve, reject) => {
      const r = indexedDB.open("elbhery.pos.demo", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("workspace");
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  return connection;
}
const channel =
  typeof window !== "undefined" && typeof BroadcastChannel === "function"
    ? new BroadcastChannel("elbhery.pos.events")
    : null;
if (channel) channel.onmessage = () => load().catch(() => {});
async function transaction(fn, announce) {
  const conn = await db();
  return new Promise((resolve, reject) => {
    const tx = conn.transaction("workspace", "readwrite"),
      table = tx.objectStore("workspace"),
      read = table.get("state");
    let data, result, err;
    read.onsuccess = () => {
      try {
        data = read.result || seed();
        if (data.version !== 1) throw Error("version");
        result = fn?.(data);
        if (fn || !read.result) table.put(data, "state");
      } catch (e) {
        err = e;
        tx.abort();
      }
    };
    tx.onabort = () => reject(err || tx.error || Error("storage"));
    tx.oncomplete = () => {
      store.dispatch(slice.actions.loaded(data));
      if (announce) channel?.postMessage(1);
      resolve(result);
    };
  });
}
export const load = () => transaction(null, false);
export const commit = (fn) => transaction(fn, true);
