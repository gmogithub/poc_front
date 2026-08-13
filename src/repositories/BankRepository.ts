import {TABLES} from "../db/database.ts";
import {Table} from "../db/Table.ts";
import type {BankRecord} from "../db/records.ts";

/** Accès aux banques, rattachées à un utilisateur (index `userId`). */
export class BankRepository {
  private readonly table = new Table<BankRecord>(TABLES.banks);

  public findByUserId(userId: number): Promise<BankRecord[]> {
    return this.table.findByIndex("userId", userId);
  }

  public findById(id: number): Promise<BankRecord | null> {
    return this.table.findByKey(id);
  }

  /**
   * L'IBAN sert de clé naturelle : les payloads du store n'ont pas d'`id`,
   * c'est donc lui qui permet de retrouver la ligne à mettre à jour.
   */
  public async findByIban(userId: number, iban: string): Promise<BankRecord | null> {
    const banks = await this.findByUserId(userId);

    return banks.find(bank => bank.iban === iban) ?? null;
  }

  public save(bank: BankRecord): Promise<void> {
    return this.table.save(bank);
  }
}

export const bankRepository = new BankRepository();