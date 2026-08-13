import {TABLES} from "../db/database.ts";
import {Table} from "../db/Table.ts";
import type {TransactionRecord} from "../db/records.ts";

/** Accès aux transactions, rattachées à une banque (index `bankId`). */
export class TransactionRepository {
  private readonly table = new Table<TransactionRecord>(TABLES.transactions);

  public findByBankId(bankId: number): Promise<TransactionRecord[]> {
    return this.table.findByIndex("bankId", bankId);
  }

  public save(transaction: TransactionRecord): Promise<void> {
    return this.table.save(transaction);
  }
}

export const transactionRepository = new TransactionRepository();