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
}

export const bankRepository = new BankRepository();