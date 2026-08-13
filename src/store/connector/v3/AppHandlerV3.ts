import type {
  AddressPayload,
  ApplicationStore,
  BankPayload,
  TransactionPayload,
  UserPayload
} from "../../appSyncStore.ts";
import type {DataAccessor} from "../AppHandler.ts";
import {Handler, ListHandler} from "../AppHandler.ts";
import {loadApplicationStore} from "../../loadApplicationStore.ts";
import {createView} from "./View.ts";
import type {View} from "./View.ts";
import {Draft} from "./Draft.ts";
import {DISCARD, refreshSlice} from "./sync.ts";
import {
  readAddress,
  readBank,
  readBanks,
  readTransaction,
  readTransactions,
  readUserScalars,
  writeAddress,
  writeBank,
  writeTransaction,
  writeUser
} from "./bridge.ts";

/**
 * V3 : même hiérarchie qu'en v1, mais `get()` et `draft()` remplacent l'accès nu.
 *
 *   v1  app.currentUser().get().lastName
 *   v3  app.currentUser().get().sync().lastName        ← relit la base au passage
 *
 *   v1  app.currentUser().updateLastName("Durand")     ← store seulement
 *   v3  app.currentUser().draft().set("lastName", "Durand").save()   ← store + base
 *
 * `sync()` et `save()` sont les deux sens du même pont : c'est la première
 * version où le store peut écrire en base, et uniquement sur `save()` explicite.
 */

/** Identité côté base, transmise de handler en handler (le store, lui, n'a pas de clés). */
export interface V3Context {
  userId: () => number;
}

/** Contexte enrichi de l'IBAN, clé naturelle d'une banque. */
interface BankContext extends V3Context {
  iban: () => string | null;
}

export class AppHandlerV3 extends Handler<ApplicationStore> {
  private readonly currentUserHandler: CurrentUserHandlerV3;

  public constructor(accessor: DataAccessor<ApplicationStore>) {
    super(accessor);
    this.currentUserHandler = new CurrentUserHandlerV3(this.focus("currentUser"), {
      userId: () => this.getStore().currentUser.id,
    });
  }

  public get(): View<ApplicationStore> {
    return createView(this.getStore(), {
      refresh: () => this.refresh(),
      current: () => this.get(),
    });
  }

  public currentUser(): CurrentUserHandlerV3 {
    return this.currentUserHandler;
  }

  /** Au niveau racine, `sync()` recharge tout le store depuis la base. */
  private refresh(): Promise<void> {
    return refreshSlice(this.slice(), () => loadApplicationStore());
  }

  private slice() {
    return {read: () => this.getStore(), write: (next: ApplicationStore) => this.setStore(next)};
  }
}

export class CurrentUserHandlerV3 extends Handler<UserPayload> {
  private readonly context: V3Context;
  private readonly addressHandler: AddressHandlerV3;
  private readonly banksHandler: BanksHandlerV3;

  public constructor(accessor: DataAccessor<UserPayload>, context: V3Context) {
    super(accessor);
    this.context = context;
    this.addressHandler = new AddressHandlerV3(this.focus("address"), context);
    this.banksHandler = new BanksHandlerV3(this.focus("banks"), context);
  }

  public get(): View<UserPayload> {
    return createView(this.getStore(), {
      refresh: () => this.refresh(),
      current: () => this.get(),
    });
  }

  public draft(): Draft<UserPayload> {
    return new Draft(this.getStore(), {
      apply: next => this.setStore(next),
      persist: next => writeUser(next),
      view: () => this.get(),
    });
  }

  public address(): AddressHandlerV3 {
    return this.addressHandler;
  }

  public banks(): BanksHandlerV3 {
    return this.banksHandler;
  }

  /** Ne rafraîchit que les champs propres à l'utilisateur ; adresse et banques ont leur propre `sync()`. */
  private refresh(): Promise<void> {
    return refreshSlice(
      {read: () => this.getStore(), write: next => this.setStore(next)},
      async before => {
        const scalars = await readUserScalars(this.context.userId());

        return scalars === null ? DISCARD : {...before, ...scalars};
      },
    );
  }
}

export class AddressHandlerV3 extends Handler<AddressPayload | null> {
  private readonly context: V3Context;

  public constructor(accessor: DataAccessor<AddressPayload | null>, context: V3Context) {
    super(accessor);
    this.context = context;
  }

  public get(): View<AddressPayload> | null {
    const address = this.getStore();

    if (address === null) {
      return null;
    }

    return createView(address, {
      refresh: () => this.refresh(),
      current: () => this.get(),
    });
  }

  /** Sans adresse en cours, le brouillon part d'une adresse vide : `save()` créera la ligne. */
  public draft(): Draft<AddressPayload> {
    return new Draft(this.getStore() ?? {street: "", city: "", zipCode: "", country: ""}, {
      apply: next => this.setStore(next),
      persist: next => writeAddress(this.context.userId(), next),
      view: () => this.get(),
    });
  }

  /** Supprime l'adresse du store ET de la base. */
  public async clearAndSave(): Promise<void> {
    this.setStore(null);
    await writeAddress(this.context.userId(), null);
  }

  private refresh(): Promise<void> {
    return refreshSlice(
      {read: () => this.getStore(), write: next => this.setStore(next)},
      () => readAddress(this.context.userId()),
    );
  }
}

export class BanksHandlerV3 extends ListHandler<BankPayload> {
  private readonly context: V3Context;

  public constructor(accessor: DataAccessor<BankPayload[]>, context: V3Context) {
    super(accessor);
    this.context = context;
  }

  public at(index: number): BankHandlerV3 {
    return new BankHandlerV3(this.focusIndex(index), this.context);
  }

  /**
   * Pas de `View` sur une liste : une vue est un objet augmenté, et augmenter
   * un tableau donnerait un objet indexé illisible. `sync()` est donc porté
   * par le handler, avec le même contrat qu'ailleurs.
   */
  public sync(): BankPayload[] {
    void this.refresh();

    return this.list();
  }

  public async syncNow(): Promise<BankPayload[]> {
    await this.refresh();

    return this.list();
  }

  private refresh(): Promise<void> {
    return refreshSlice(
      {read: () => this.getStore(), write: next => this.setStore(next)},
      () => readBanks(this.context.userId()),
    );
  }
}

export class BankHandlerV3 extends Handler<BankPayload | null> {
  private readonly context: V3Context;
  private readonly transactionsHandler: TransactionsHandlerV3;

  public constructor(accessor: DataAccessor<BankPayload | null>, context: V3Context) {
    super(accessor);
    this.context = context;
    this.transactionsHandler = new TransactionsHandlerV3(this.focusTransactions(), {
      userId: context.userId,
      iban: () => this.getStore()?.iban ?? null,
    });
  }

  public get(): View<BankPayload> | null {
    const bank = this.getStore();

    if (bank === null) {
      return null;
    }

    return createView(bank, {
      refresh: () => this.refresh(),
      current: () => this.get(),
    });
  }

  /** `null` si l'index ne désigne aucune banque : rien à éditer. */
  public draft(): Draft<BankPayload> | null {
    const bank = this.getStore();

    if (bank === null) {
      return null;
    }

    // L'IBAN est capturé AVANT modification : le brouillon peut donc le changer.
    const originalIban = bank.iban;

    return new Draft(bank, {
      apply: next => this.setStore(next),
      persist: next => writeBank(this.context.userId(), originalIban, next),
      view: () => this.get(),
    });
  }

  public transactions(): TransactionsHandlerV3 {
    return this.transactionsHandler;
  }

  /** Ne rafraîchit que les champs de la banque ; les transactions ont leur propre `sync()`. */
  private refresh(): Promise<void> {
    return refreshSlice(
      {read: () => this.getStore(), write: next => this.setStore(next)},
      async before => {
        if (before === null) {
          return DISCARD;
        }

        const bank = await readBank(this.context.userId(), before.iban);

        return bank === null ? DISCARD : {...before, code: bank.code, label: bank.label, iban: bank.iban};
      },
    );
  }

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

export class TransactionsHandlerV3 extends ListHandler<TransactionPayload> {
  private readonly context: BankContext;

  public constructor(accessor: DataAccessor<TransactionPayload[]>, context: BankContext) {
    super(accessor);
    this.context = context;
  }

  public at(index: number): TransactionHandlerV3 {
    return new TransactionHandlerV3(this.focusIndex(index), this.context, index);
  }

  public sync(): TransactionPayload[] {
    void this.refresh();

    return this.list();
  }

  public async syncNow(): Promise<TransactionPayload[]> {
    await this.refresh();

    return this.list();
  }

  private refresh(): Promise<void> {
    return refreshSlice(
      {read: () => this.getStore(), write: next => this.setStore(next)},
      async () => {
        const iban = this.context.iban();

        return iban === null ? DISCARD : await readTransactions(this.context.userId(), iban);
      },
    );
  }
}

export class TransactionHandlerV3 extends Handler<TransactionPayload | null> {
  private readonly context: BankContext;
  /** Position dans la banque : à défaut de clé primaire dans le store, c'est l'identité. */
  private readonly index: number;

  public constructor(accessor: DataAccessor<TransactionPayload | null>, context: BankContext, index: number) {
    super(accessor);
    this.context = context;
    this.index = index;
  }

  public get(): View<TransactionPayload> | null {
    const transaction = this.getStore();

    if (transaction === null) {
      return null;
    }

    return createView(transaction, {
      refresh: () => this.refresh(),
      current: () => this.get(),
    });
  }

  public draft(): Draft<TransactionPayload> | null {
    const transaction = this.getStore();

    if (transaction === null) {
      return null;
    }

    return new Draft(transaction, {
      apply: next => this.setStore(next),
      persist: next => this.persist(next),
      view: () => this.get(),
    });
  }

  private persist(transaction: TransactionPayload): Promise<void> {
    const iban = this.context.iban();

    if (iban === null) {
      return Promise.reject(new Error("Transaction orpheline : aucune banque associée."));
    }

    return writeTransaction(this.context.userId(), iban, this.index, transaction);
  }

  private refresh(): Promise<void> {
    return refreshSlice(
      {read: () => this.getStore(), write: next => this.setStore(next)},
      async () => {
        const iban = this.context.iban();

        if (iban === null) {
          return DISCARD;
        }

        return await readTransaction(this.context.userId(), iban, this.index) ?? DISCARD;
      },
    );
  }
}