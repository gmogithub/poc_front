import type {
  AddressPayload,
  ApplicationStore,
  BankPayload,
  TransactionPayload,
  TransactionStatus,
  UserPayload
} from "../appSyncStore.ts";
import {Handler} from "./AppHandler.ts";

/**
 * V2 : API PLATE. Tout passe par `app`, la profondeur devient un paramètre.
 *
 *   v1  app.currentUser().banks().at(0).transactions().at(2).updateStatus("traité")
 *   v2  app.updateTransactionStatus(0, 2, "traité")
 *
 * Aucun sous-handler, aucun `focus()` : chaque méthode part de la racine et
 * réécrit le chemin complet. Le store, lui, est strictement le même qu'en v1 —
 * les deux versions lisent et écrivent la même donnée.
 */
export class AppHandlerV2 extends Handler<ApplicationStore> {

  /* ------------------------------------------------------------------ *
   * Lectures
   * ------------------------------------------------------------------ */

  public get(): ApplicationStore {
    return this.getStore();
  }

  public partner(): string {
    return this.getStore().partner;
  }

  public currentUser(): UserPayload {
    return this.getStore().currentUser;
  }

  public address(): AddressPayload | null {
    return this.getStore().currentUser.address;
  }

  public banks(): BankPayload[] {
    return this.getStore().currentUser.banks;
  }

  /** `null` si l'index ne désigne aucune banque : même contrat qu'en v1. */
  public bank(bankIndex: number): BankPayload | null {
    return this.banks()[bankIndex] ?? null;
  }

  /** Liste vide si la banque n'existe pas : la lecture ne jette jamais. */
  public transactions(bankIndex: number): TransactionPayload[] {
    return this.bank(bankIndex)?.transactions ?? [];
  }

  public transaction(bankIndex: number, transactionIndex: number): TransactionPayload | null {
    return this.transactions(bankIndex)[transactionIndex] ?? null;
  }

  /* ------------------------------------------------------------------ *
   * Écritures — utilisateur
   * ------------------------------------------------------------------ */

  public updateLastName(lastName: string) {
    this.setCurrentUser({...this.currentUser(), lastName: lastName});
  }

  public setAddress(address: AddressPayload) {
    this.setCurrentUser({...this.currentUser(), address: address});
  }

  public clearAddress() {
    this.setCurrentUser({...this.currentUser(), address: null});
  }

  /* ------------------------------------------------------------------ *
   * Écritures — banques
   * ------------------------------------------------------------------ */

  public addBank(bank: BankPayload) {
    this.setBanks([...this.banks(), bank]);
  }

  public updateBank(bankIndex: number, changes: Partial<BankPayload>) {
    const bank = this.bank(bankIndex);

    if (bank === null) {
      return;
    }

    this.setBanks(this.banks().map((current, index) => index === bankIndex ? {...bank, ...changes} : current));
  }

  public removeBank(bankIndex: number) {
    this.setBanks(this.banks().filter((_, index) => index !== bankIndex));
  }

  /* ------------------------------------------------------------------ *
   * Écritures — transactions (la banque cible est un paramètre)
   * ------------------------------------------------------------------ */

  public addTransaction(bankIndex: number, transaction: TransactionPayload) {
    if (this.bank(bankIndex) === null) {
      return;
    }

    this.setTransactions(bankIndex, [...this.transactions(bankIndex), transaction]);
  }

  public updateTransaction(bankIndex: number, transactionIndex: number, changes: Partial<TransactionPayload>) {
    const transaction = this.transaction(bankIndex, transactionIndex);

    if (transaction === null) {
      return;
    }

    this.setTransactions(
      bankIndex,
      this.transactions(bankIndex).map((current, index) => index === transactionIndex
        ? {...transaction, ...changes}
        : current),
    );
  }

  public updateTransactionStatus(bankIndex: number, transactionIndex: number, status: TransactionStatus) {
    this.updateTransaction(bankIndex, transactionIndex, {status: status});
  }

  public removeTransaction(bankIndex: number, transactionIndex: number) {
    if (this.bank(bankIndex) === null) {
      return;
    }

    this.setTransactions(bankIndex, this.transactions(bankIndex).filter((_, index) => index !== transactionIndex));
  }

  /* ------------------------------------------------------------------ *
   * Réécriture du chemin racine → feuille.
   * Ce que `focus()` faisait en v1 est ici recomposé à la main à chaque écriture.
   * ------------------------------------------------------------------ */

  private setCurrentUser(currentUser: UserPayload) {
    this.setStore({...this.getStore(), currentUser: currentUser});
  }

  private setBanks(banks: BankPayload[]) {
    this.setCurrentUser({...this.currentUser(), banks: banks});
  }

  private setTransactions(bankIndex: number, transactions: TransactionPayload[]) {
    const bank = this.bank(bankIndex);

    if (bank === null) {
      return;
    }

    this.setBanks(this.banks().map((current, index) => index === bankIndex
      ? {...bank, transactions: transactions}
      : current));
  }
}