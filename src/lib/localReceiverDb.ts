import type { ReceiverProfile } from "./mockBankApi";

const DB_NAME = "rakshak_local_db";
const DB_VERSION = 1;
const RECEIVER_STORE = "receivers";
const QR_STORE = "qr_map";

export interface LocalReceiverRecord extends ReceiverProfile {
  updatedAt: number;
}

interface QrMapRecord {
  qrKey: string;
  upiId: string;
  updatedAt: number;
}

let dbPromise: Promise<IDBDatabase> | null = null;

const normalize = (value: string) => value.trim().toLowerCase();

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(RECEIVER_STORE)) {
        db.createObjectStore(RECEIVER_STORE, { keyPath: "upiId" });
      }
      if (!db.objectStoreNames.contains(QR_STORE)) {
        db.createObjectStore(QR_STORE, { keyPath: "qrKey" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

export async function getReceiverByUpi(upiId: string): Promise<LocalReceiverRecord | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(RECEIVER_STORE, "readonly");
    const store = tx.objectStore(RECEIVER_STORE);
    const req = store.get(normalize(upiId));
    req.onsuccess = () => resolve((req.result as LocalReceiverRecord) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function getReceiverByQr(qrPayload: string): Promise<LocalReceiverRecord | null> {
  const db = await openDb();
  const qrKey = normalize(qrPayload);

  const qrMap = await new Promise<QrMapRecord | null>((resolve, reject) => {
    const tx = db.transaction(QR_STORE, "readonly");
    const store = tx.objectStore(QR_STORE);
    const req = store.get(qrKey);
    req.onsuccess = () => resolve((req.result as QrMapRecord) ?? null);
    req.onerror = () => reject(req.error);
  });

  if (!qrMap?.upiId) return null;
  return getReceiverByUpi(qrMap.upiId);
}

export async function upsertReceiver(
  profile: ReceiverProfile,
  qrPayload?: string,
): Promise<LocalReceiverRecord> {
  const db = await openDb();
  const normalizedUpi = normalize(profile.upiId);
  const record: LocalReceiverRecord = {
    ...profile,
    upiId: normalizedUpi,
    updatedAt: Date.now(),
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction([RECEIVER_STORE, QR_STORE], "readwrite");
    tx.objectStore(RECEIVER_STORE).put(record);

    if (qrPayload) {
      const qrRecord: QrMapRecord = {
        qrKey: normalize(qrPayload),
        upiId: normalizedUpi,
        updatedAt: Date.now(),
      };
      tx.objectStore(QR_STORE).put(qrRecord);
    }

    tx.oncomplete = () => resolve(record);
    tx.onerror = () => reject(tx.error);
  });
}

export async function updateReceiverImage(upiId: string, imageDataUrl: string): Promise<LocalReceiverRecord | null> {
  const existing = await getReceiverByUpi(upiId);
  if (!existing) return null;
  const updated: LocalReceiverRecord = {
    ...existing,
    photoUrl: imageDataUrl,
    updatedAt: Date.now(),
  };
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(RECEIVER_STORE, "readwrite");
    tx.objectStore(RECEIVER_STORE).put(updated);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  return updated;
}
