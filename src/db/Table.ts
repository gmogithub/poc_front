import {openDatabase} from "./database.ts";
import type {TableName} from "./database.ts";

/**
 * Accès bas niveau à une table. Ne connaît RIEN du métier : les repositories
 * s'appuient dessus pour ne pas répéter la plomberie IndexedDB (transactions,
 * requêtes, promesses).
 *
 * Toute lecture renvoie des objets désérialisés par IndexedDB, donc déjà
 * détachés de la base : les muter ne peut pas affecter le contenu stocké.
 */
export class Table<Row> {
  private readonly name: TableName;

  public constructor(name: TableName) {
    this.name = name;
  }

  public findAll(): Promise<Row[]> {
    return this.run("readonly", store => store.getAll());
  }

  public async findByKey(key: IDBValidKey): Promise<Row | null> {
    const row = await this.run<Row | undefined>("readonly", store => store.get(key));

    return row ?? null;
  }

  /** Lecture par clé étrangère (index déclaré dans `createSchema`). */
  public findByIndex(indexName: string, value: IDBValidKey): Promise<Row[]> {
    return this.run("readonly", store => store.index(indexName).getAll(value));
  }

  public async save(row: Row): Promise<void> {
    await this.run("readwrite", store => store.put(row));
  }

  public async remove(key: IDBValidKey): Promise<void> {
    await this.run("readwrite", store => store.delete(key));
  }

  private async run<Result>(
    mode: IDBTransactionMode,
    query: (store: IDBObjectStore) => IDBRequest,
  ): Promise<Result> {
    const database = await openDatabase();

    return new Promise<Result>((resolve, reject) => {
      const transaction = database.transaction(this.name, mode);
      const request = query(transaction.objectStore(this.name));

      request.onsuccess = () => resolve(request.result as Result);
      request.onerror = () => reject(request.error);
      transaction.onabort = () => reject(transaction.error);
    });
  }
}