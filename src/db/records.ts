import type {TransactionStatus, UserPayload} from "../store/appSyncStore.ts";

/**
 * Forme des lignes STOCKÉES en base. Volontairement distincte des payloads du store :
 * ici il y a des clés primaires et des clés étrangères, là-bas une arborescence.
 * C'est cette différence qui empêche de brancher l'un sur l'autre par accident.
 */

export interface UserRecord {
  id: number;
  lastName: string;
  firstName: string;
  access: unknown;
  role: UserPayload["role"];
}

export interface AddressRecord {
  id: number;
  userId: number;
  street: string;
  city: string;
  country: string;
  zipCode: string;
}

export interface BankRecord {
  id: number;
  userId: number;
  code: string;
  label: string;
  iban: string;
}

export interface TransactionRecord {
  id: number;
  bankId: number;
  label: string;
  amount: number;
  status: TransactionStatus;
}

/** Table clé/valeur pour les réglages applicatifs (partenaire courant, etc.). */
export interface SettingRecord {
  key: string;
  value: string;
}