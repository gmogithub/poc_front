import {SEED_ADDRESSES, SEED_BANKS, SEED_SETTINGS, SEED_TRANSACTIONS, SEED_USERS} from "./seed.ts";

export const DATABASE_NAME = "selfmed-poc";
/** Incrémenter pour rejouer la création du schéma (et le seed) après un changement. */
export const DATABASE_VERSION = 1;

/** Noms des object stores = les "tables". Passer par cet objet, jamais par une chaîne libre. */
export const TABLES = {
  users: "users",
  addresses: "addresses",
  banks: "banks",
  transactions: "transactions",
  settings: "settings",
} as const;

export type TableName = typeof TABLES[keyof typeof TABLES];

let databasePromise: Promise<IDBDatabase> | null = null;

/** Ouverture unique et partagée : tous les repositories tapent sur la même connexion. */
export function openDatabase(): Promise<IDBDatabase> {
  if (databasePromise === null) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

      request.onupgradeneeded = () => createSchema(request.result, request.transaction);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  return databasePromise;
}

/**
 * Schéma + seed, joués dans la transaction de montée de version.
 * Les clés étrangères sont indexées : c'est ce qui permet aux repositories
 * de charger "les banques de l'utilisateur" sans balayer toute la table.
 */
function createSchema(database: IDBDatabase, transaction: IDBTransaction | null) {
  if (transaction === null) {
    return;
  }

  if (!database.objectStoreNames.contains(TABLES.users)) {
    database.createObjectStore(TABLES.users, {keyPath: "id"});
  }

  if (!database.objectStoreNames.contains(TABLES.addresses)) {
    const addresses = database.createObjectStore(TABLES.addresses, {keyPath: "id"});
    addresses.createIndex("userId", "userId", {unique: true});
  }

  if (!database.objectStoreNames.contains(TABLES.banks)) {
    const banks = database.createObjectStore(TABLES.banks, {keyPath: "id"});
    banks.createIndex("userId", "userId", {unique: false});
  }

  if (!database.objectStoreNames.contains(TABLES.transactions)) {
    const transactions = database.createObjectStore(TABLES.transactions, {keyPath: "id"});
    transactions.createIndex("bankId", "bankId", {unique: false});
  }

  if (!database.objectStoreNames.contains(TABLES.settings)) {
    database.createObjectStore(TABLES.settings, {keyPath: "key"});
  }

  seed(transaction);
}

function seed(transaction: IDBTransaction) {
  for (const user of SEED_USERS) {
    transaction.objectStore(TABLES.users).put(user);
  }

  for (const address of SEED_ADDRESSES) {
    transaction.objectStore(TABLES.addresses).put(address);
  }

  for (const bank of SEED_BANKS) {
    transaction.objectStore(TABLES.banks).put(bank);
  }

  for (const bankTransaction of SEED_TRANSACTIONS) {
    transaction.objectStore(TABLES.transactions).put(bankTransaction);
  }

  for (const setting of SEED_SETTINGS) {
    transaction.objectStore(TABLES.settings).put(setting);
  }
}

/** Supprime la base : au prochain `openDatabase()`, schéma et seed sont rejoués. */
export function deleteDatabase(): Promise<void> {
  databasePromise = null;

  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DATABASE_NAME);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => resolve();
  });
}