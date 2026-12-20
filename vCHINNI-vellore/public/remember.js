const DB_NAME = "vchinni-device-login";
const STORE = "device";
const RECORD = "remembered";

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transaction(mode, action) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function hasRememberedLogin() {
  if (!globalThis.indexedDB || !globalThis.crypto?.subtle) return false;
  try {
    return (
      (await transaction("readonly", (store) => store.count(RECORD))) === 1
    );
  } catch {
    return false;
  }
}

export async function saveRememberedLogin(username, password) {
  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(
    JSON.stringify({ username, password }),
  );
  try {
    const encrypted = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      plaintext,
    );
    await transaction("readwrite", (store) =>
      store.put({ key, iv, encrypted }, RECORD),
    );
  } finally {
    plaintext.fill(0);
  }
}

export async function readRememberedLogin() {
  if (!globalThis.indexedDB || !globalThis.crypto?.subtle) return null;
  const record = await transaction("readonly", (store) => store.get(RECORD));
  if (!record) return null;
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: record.iv },
    record.key,
    record.encrypted,
  );
  try {
    const value = JSON.parse(new TextDecoder().decode(plaintext));
    if (
      typeof value.username !== "string" ||
      typeof value.password !== "string"
    )
      return null;
    return value;
  } finally {
    new Uint8Array(plaintext).fill(0);
  }
}

export async function forgetRememberedLogin() {
  if (!globalThis.indexedDB) return;
  await transaction("readwrite", (store) => store.delete(RECORD));
}
