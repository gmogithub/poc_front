import type {
  AddressPayload,
  ApplicationStore,
  BankPayload,
  TransactionPayload,
  TransactionStatus,
  UserPayload
} from "../appSyncStore.ts";

/**
 * Un DataAccessor = un accès lecture / écriture à une tranche du store principal.
 * Un handler ne stocke jamais la donnée : il lit et réécrit toujours dans le store racine.
 */
export interface DataAccessor<Data> {
  get: () => Data;
  set: (next: Data) => void;
}

export class Handler<Data> {
  private readonly accessor: DataAccessor<Data>;

  public constructor(accessor: DataAccessor<Data>) {
    this.accessor = accessor;
  }

  protected getStore(): Data {
    return this.accessor.get();
  }

  /** Réécrit la tranche : la mise à jour remonte jusqu'au store racine, qui notifie React. */
  protected setStore(store: Data) {
    this.accessor.set(store);
  }

  /** Construit l'accessor d'une clé enfant, à passer à un sous-handler. */
  protected focus<K extends keyof Data>(key: K): DataAccessor<Data[K]> {
    return {
      get: () => this.getStore()[key],
      set: (next: Data[K]) => {
        this.setStore({...this.getStore(), [key]: next} as Data);
      },
    };
  }
}

/**
 * Tranche collection. Porte les opérations de LISTE ; les opérations sur un
 * élément précis passent par `at(index)`, que chaque sous-classe implémente
 * pour renvoyer le handler d'item correspondant.
 */
export abstract class ListHandler<Item> extends Handler<Item[]> {
  public abstract at(index: number): Handler<Item | null>;

  public list() {
    return this.getStore();
  }

  public count() {
    return this.getStore().length;
  }

  public add(item: Item) {
    this.setStore([...this.getStore(), item]);
  }

  public removeAt(index: number) {
    this.setStore(this.getStore().filter((_, i) => i !== index));
  }

  public clear() {
    this.setStore([]);
  }

  /**
   * Équivalent de `focus()` pour un index : réécrit la liste entière (jamais mutée).
   * Index hors bornes = accessor "vide" : lecture null, écriture sans effet.
   */
  protected focusIndex(index: number): DataAccessor<Item | null> {
    return {
      get: () => this.getStore()[index] ?? null,
      set: (next: Item | null) => {
        const items = this.getStore();

        if (next === null || items[index] === undefined) {
          return;
        }

        this.setStore(items.map((item, i) => i === index ? next : item));
      },
    };
  }
}

export class AppHandler extends Handler<ApplicationStore> {
  private readonly currentUserHandler: CurrentUserHandler;

  public constructor(accessor: DataAccessor<ApplicationStore>) {
    super(accessor);
    this.currentUserHandler = new CurrentUserHandler(this.focus("currentUser"));
  }

  public get() {
    return this.getStore();
  }

  public currentUser() {
    return this.currentUserHandler;
  }
}

export class CurrentUserHandler extends Handler<UserPayload> {
  private readonly addressHandler: AddressHandler;
  private readonly banksHandler: BanksHandler;


  constructor(accessor: DataAccessor<UserPayload>) {
    super(accessor);
    this.addressHandler = new AddressHandler(this.focus("address"));
    this.banksHandler = new BanksHandler(this.focus("banks"));
  }

  public get() {
    return this.getStore();
  }

  public address() {
    return this.addressHandler;
  }

  public banks() {
    return this.banksHandler;
  }

  public updateLastName(lastName: string) {
    this.setStore({
      ...this.getStore(),
      lastName: lastName
    });
  }
}

/**
 * Tranche optionnelle : le handler porte le `| null` (et non un `!`),
 * ce qui force l'appelant à traiter le cas "pas encore d'adresse".
 * `focus()` reste indisponible ici tant que la valeur peut être null.
 */
export class AddressHandler extends Handler<AddressPayload | null> {
  public get() {
    return this.getStore();
  }

  public set(address: AddressPayload) {
    this.setStore(address);
  }

  public setStreet() {

  }

  public updateStreet<V>(_propName: keyof AddressPayload, _value: V) {

  }

  public clear() {
    this.setStore(null);
  }
}

/** Liste des banques de l'utilisateur. Une banque = `at(index)`. */
export class BanksHandler extends ListHandler<BankPayload> {
  public at(index: number) {
    return new BankHandler(this.focusIndex(index));
  }
}

/**
 * Une banque de la liste. Le `| null` est porté par le handler (index hors bornes),
 * ce qui force l'appelant à traiter le cas "cette banque n'existe pas / plus".
 */
export class BankHandler extends Handler<BankPayload | null> {
  private readonly transactionsHandler: TransactionsHandler;

  public constructor(accessor: DataAccessor<BankPayload | null>) {
    super(accessor);
    this.transactionsHandler = new TransactionsHandler(this.focusTransactions());
  }

  public get() {
    return this.getStore();
  }

  public set(bank: BankPayload) {
    this.setStore(bank);
  }

  public update(changes: Partial<BankPayload>) {
    const bank = this.getStore();

    if (bank === null) {
      return;
    }

    this.setStore({...bank, ...changes});
  }

  public transactions() {
    return this.transactionsHandler;
  }

  /**
   * `focus()` est inutilisable ici (la tranche peut être null) : on construit
   * l'accessor à la main. Sans banque, il n'y a rien où rattacher les transactions,
   * donc la lecture renvoie une liste vide et l'écriture est ignorée.
   */
  private focusTransactions(): DataAccessor<TransactionPayload[]> {
    return {
      get: () => this.getStore()?.transactions ?? [],
      set: (next: TransactionPayload[]) => {
        const bank = this.getStore();

        if (bank === null) {
          return;
        }

        this.setStore({...bank, transactions: next});
      },
    };
  }
}

/** Liste des transactions d'une banque. Une transaction = `at(index)`. */
export class TransactionsHandler extends ListHandler<TransactionPayload> {
  public at(index: number) {
    return new TransactionHandler(this.focusIndex(index));
  }
}

/** Une transaction de la liste : label / montant / statut. */
export class TransactionHandler extends Handler<TransactionPayload | null> {
  public get() {
    return this.getStore();
  }

  public set(transaction: TransactionPayload) {
    this.setStore(transaction);
  }

  public updateStatus(status: TransactionStatus) {
    this.update({status: status});
  }

  public update(changes: Partial<TransactionPayload>) {
    const transaction = this.getStore();

    if (transaction === null) {
      return;
    }

    this.setStore({...transaction, ...changes});
  }
}