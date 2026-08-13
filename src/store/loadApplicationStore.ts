import type {AddressPayload, ApplicationStore, BankPayload, TransactionPayload, UserPayload} from "./appSyncStore.ts";
import type {AddressRecord, BankRecord, TransactionRecord, UserRecord} from "../db/records.ts";
import {userRepository} from "../repositories/UserRepository.ts";
import {addressRepository} from "../repositories/AddressRepository.ts";
import {bankRepository} from "../repositories/BankRepository.ts";
import {transactionRepository} from "../repositories/TransactionRepository.ts";
import {settingRepository} from "../repositories/SettingRepository.ts";

/**
 * SEUL point de contact entre la base et le store, et il ne va que dans un sens :
 * base → store. Il n'existe volontairement aucune fonction inverse.
 *
 * Le mapping ci-dessous laisse les clés (`id`, `userId`, `bankId`) au vestiaire :
 * une fois dans le store, une donnée n'a plus de quoi désigner sa ligne en base.
 * C'est ce qui garantit qu'une écriture via un handler ne peut pas atteindre IndexedDB.
 */
export async function loadApplicationStore(): Promise<ApplicationStore> {
  const [partner, currentUserId] = await Promise.all([
    settingRepository.findValue("partner"),
    settingRepository.findValue("currentUserId"),
  ]);

  const user = await userRepository.findById(Number(currentUserId ?? 1));

  if (user === null) {
    throw new Error(`Utilisateur ${currentUserId} introuvable en base.`);
  }

  const [address, banks] = await Promise.all([
    addressRepository.findByUserId(user.id),
    loadBanks(user.id),
  ]);

  return {
    partner: partner ?? "inconnu",
    currentUser: toUserPayload(user, address, banks),
  };
}

/** Une requête par banque, jouées en parallèle (index `bankId`). */
async function loadBanks(userId: number): Promise<BankPayload[]> {
  const banks = await bankRepository.findByUserId(userId);

  return Promise.all(banks.map(async bank => {
    const transactions = await transactionRepository.findByBankId(bank.id);

    return toBankPayload(bank, transactions);
  }));
}

function toUserPayload(user: UserRecord, address: AddressRecord | null, banks: BankPayload[]): UserPayload {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    access: user.access,
    role: user.role,
    address: address === null ? null : toAddressPayload(address),
    banks: banks,
  };
}

export function toAddressPayload(address: AddressRecord): AddressPayload {
  return {
    street: address.street,
    city: address.city,
    zipCode: address.zipCode,
    country: address.country,
  };
}

export function toBankPayload(bank: BankRecord, transactions: TransactionRecord[]): BankPayload {
  return {
    code: bank.code,
    label: bank.label,
    iban: bank.iban,
    transactions: transactions.map(toTransactionPayload),
  };
}

export function toTransactionPayload(transaction: TransactionRecord): TransactionPayload {
  return {
    label: transaction.label,
    amount: transaction.amount,
    status: transaction.status,
  };
}