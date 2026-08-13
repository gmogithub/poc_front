import {TABLES} from "../db/database.ts";
import {Table} from "../db/Table.ts";
import type {SettingRecord} from "../db/records.ts";

/** Réglages applicatifs (partenaire courant, utilisateur connecté…). */
export class SettingRepository {
  private readonly table = new Table<SettingRecord>(TABLES.settings);

  public async findValue(key: string): Promise<string | null> {
    const setting = await this.table.findByKey(key);

    return setting?.value ?? null;
  }
}

export const settingRepository = new SettingRepository();