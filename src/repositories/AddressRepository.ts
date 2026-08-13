import {TABLES} from "../db/database.ts";
import {Table} from "../db/Table.ts";
import type {AddressRecord} from "../db/records.ts";

/** Accès aux adresses, rattachées à un utilisateur (index `userId`, unique). */
export class AddressRepository {
  private readonly table = new Table<AddressRecord>(TABLES.addresses);

  public async findByUserId(userId: number): Promise<AddressRecord | null> {
    const addresses = await this.table.findByIndex("userId", userId);

    return addresses[0] ?? null;
  }
}

export const addressRepository = new AddressRepository();