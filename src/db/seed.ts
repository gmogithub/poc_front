import type {AddressRecord, BankRecord, SettingRecord, TransactionRecord, UserRecord} from "./records.ts";

/**
 * Jeu de données initial, écrit UNE SEULE FOIS à la création de la base
 * (montée de version). Ensuite, la base fait foi : modifier ce fichier ne
 * change rien tant que `DATABASE_VERSION` n'est pas incrémentée.
 */

export const SEED_USERS: UserRecord[] = [
  {id: 1, lastName: "Mouyal", firstName: "Greg", access: null, role: "ec"},
];

export const SEED_ADDRESSES: AddressRecord[] = [
  {id: 1, userId: 1, street: "3 rue Voltaire", city: "Arcueil", zipCode: "94110", country: "France"},
];

export const SEED_BANKS: BankRecord[] = [
  {id: 1, userId: 1, code: "30004", label: "BNP Paribas", iban: "FR76 3000 4008 2800 0123 4567 890"},
  {id: 2, userId: 1, code: "10907", label: "Crédit Agricole", iban: "FR14 1090 7000 1234 5678 9012 345"},
  {id: 3, userId: 1, code: "16798", label: "Qonto", iban: "FR76 1679 8000 0100 0000 4321 098"},
];

export const SEED_TRANSACTIONS: TransactionRecord[] = [
  {id: 1, bankId: 1, label: "Consultation cabinet", amount: 25, status: "traité"},
  {id: 2, bankId: 1, label: "Rétrocession honoraires", amount: 1240.5, status: "en cours"},
  {id: 3, bankId: 1, label: "Abonnement logiciel", amount: -49.99, status: "traité"},
  {id: 4, bankId: 1, label: "Remboursement mutuelle", amount: 78.2, status: "annuler"},
  {id: 5, bankId: 1, label: "Téléconsultation", amount: 30, status: "en cours"},
  {id: 6, bankId: 2, label: "Loyer cabinet", amount: -850, status: "traité"},
  {id: 7, bankId: 2, label: "URSSAF - acompte", amount: -412.33, status: "en cours"},
  {id: 8, bankId: 2, label: "Virement CPAM", amount: 2310.75, status: "traité"},
];

export const SEED_SETTINGS: SettingRecord[] = [
  {key: "partner", value: "limpeed"},
  {key: "currentUserId", value: "1"},
];