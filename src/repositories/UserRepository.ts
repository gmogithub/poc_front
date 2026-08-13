import {TABLES} from "../db/database.ts";
import {Table} from "../db/Table.ts";
import type {UserRecord} from "../db/records.ts";

/** Accès aux utilisateurs. Renvoie des RECORDS : le mapping vers le store est ailleurs. */
export class UserRepository {
  private readonly table = new Table<UserRecord>(TABLES.users);

  public findById(id: number): Promise<UserRecord | null> {
    return this.table.findByKey(id);
  }

  public findAll(): Promise<UserRecord[]> {
    return this.table.findAll();
  }

  public save(user: UserRecord): Promise<void> {
    return this.table.save(user);
  }
}

export const userRepository = new UserRepository();