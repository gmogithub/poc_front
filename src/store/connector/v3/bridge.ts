import type {AddressPayload, BankPayload, TransactionPayload, UserPayload} from "../../appSyncStore.ts";
import {toAddressPayload, toBankPayload, toTransactionPayload} from "../../loadApplicationStore.ts";
import {userRepository} from "../../../repositories/UserRepository.ts";
import {addressRepository} from "../../../repositories/AddressRepository.ts";
import {bankRepository} from "../../../repositories/BankRepository.ts";
import {transactionRepository} from "../../../repositories/TransactionRepository.ts";

/**
 * Pont base ↔ store propre à la v3, et SEUL endroit du projet qui écrive
 * en base depuis le store. Les v1 et v2 restent en lecture seule.
 *
 * Les payloads du store n'ayant pas de clé primaire (choix assumé : le store ne
 * peut pas désigner une ligne), la résolution se fait par clé naturelle :
 *   utilisateur  → `payload.id`
 *   adresse      → l'unique ligne du `userId`
 *   banque       → l'IBAN
 *   transaction  → sa position dans la banque (même ordre qu'au chargement)
 */

/* --- utilisateur -------------------------------------------------------- */

export async function readUserScalars(userId: number): Promise<Partial<UserPayload> | null> {
  const user = await userRepository.findById(userId);

  if (user === null) {
    return null;
  }

  return {id: user.id, firstName: user.firstName, lastName: user.lastName, role: user.role, access: user.access};
}

export async function writeUser(user: UserPayload): Promise<void> {
  const record = await userRepository.findById(user.id);

  if (record === null) {
    throw new Error(`Utilisateur ${user.id} introuvable en base.`);
  }

  await userRepository.save({
    ...record,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    access: user.access,
  });
}

/* --- adresse ------------------------------------------------------------ */

export async function readAddress(userId: number): Promise<AddressPayload | null> {
  const address = await addressRepository.findByUserId(userId);

  return address === null ? null : toAddressPayload(address);
}

/** `null` supprime la ligne : c'est la traduction en base de `clearAddress()`. */
export async function writeAddress(userId: number, address: AddressPayload | null): Promise<void> {
  const record = await addressRepository.findByUserId(userId);

  if (address === null) {
    if (record !== null) {
      await addressRepository.remove(record.id);
    }

    return;
  }

  await addressRepository.save({
    id: record?.id ?? await addressRepository.nextId(),
    userId: userId,
    ...address,
  });
}

/* --- banques ------------------------------------------------------------ */

export async function readBanks(userId: number): Promise<BankPayload[]> {
  const banks = await bankRepository.findByUserId(userId);

  return Promise.all(banks.map(async bank => {
    const transactions = await transactionRepository.findByBankId(bank.id);

    return toBankPayload(bank, transactions);
  }));
}

export async function readBank(userId: number, iban: string): Promise<BankPayload | null> {
  const bank = await bankRepository.findByIban(userId, iban);

  if (bank === null) {
    return null;
  }

  return toBankPayload(bank, await transactionRepository.findByBankId(bank.id));
}

/**
 * `originalIban` est l'IBAN d'AVANT le brouillon : c'est lui qui identifie la
 * ligne, ce qui permet au brouillon de modifier l'IBAN lui-même.
 */
export async function writeBank(userId: number, originalIban: string, bank: BankPayload): Promise<void> {
  const record = await bankRepository.findByIban(userId, originalIban);

  if (record === null) {
    throw new Error(`Banque ${originalIban} introuvable en base.`);
  }

  await bankRepository.save({...record, code: bank.code, label: bank.label, iban: bank.iban});
}

/* --- transactions ------------------------------------------------------- */

export async function readTransactions(userId: number, iban: string): Promise<TransactionPayload[]> {
  const record = await bankRepository.findByIban(userId, iban);

  if (record === null) {
    return [];
  }

  const transactions = await transactionRepository.findByBankId(record.id);

  return transactions.map(toTransactionPayload);
}

export async function readTransaction(
  userId: number,
  iban: string,
  index: number,
): Promise<TransactionPayload | null> {
  const transactions = await readTransactions(userId, iban);

  return transactions[index] ?? null;
}

export async function writeTransaction(
  userId: number,
  iban: string,
  index: number,
  transaction: TransactionPayload,
): Promise<void> {
  const bank = await bankRepository.findByIban(userId, iban);

  if (bank === null) {
    throw new Error(`Banque ${iban} introuvable en base.`);
  }

  const records = await transactionRepository.findByBankId(bank.id);
  const record = records[index];

  if (record === undefined) {
    throw new Error(`Transaction #${index} introuvable pour la banque ${iban}.`);
  }

  await transactionRepository.save({
    ...record,
    label: transaction.label,
    amount: transaction.amount,
    status: transaction.status,
  });
}