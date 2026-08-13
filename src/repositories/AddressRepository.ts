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

  public save(address: AddressRecord): Promise<void> {
    return this.table.save(address);
  }

  public remove(id: number): Promise<void> {
    return this.table.remove(id);
  }

  /** Clé d'insertion pour une adresse qui n'existe pas encore en base. */
  public async nextId(): Promise<number> {
    const addresses = await this.table.findAll();

    return addresses.reduce((max, address) => Math.max(max, address.id), 0) + 1;
  }
}

export const addressRepository = new AddressRepository();