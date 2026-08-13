import {useSyncExternalStore} from "react";
import {AppHandler} from "./connector/AppHandler.ts";
import {loadApplicationStore} from "./loadApplicationStore.ts";

type FunctionVoid = () => void;


export interface AddressPayload {
  street: string,
  city: string,
  country: string,
  zipCode: string

}

export type TransactionStatus = "en cours" | "traité" | "annuler";

export interface TransactionPayload {
  label: string,
  amount: number,
  status: TransactionStatus
}

export interface BankPayload {
  code: string,
  label: string,
  iban: string,
  transactions: TransactionPayload[]
}

export interface UserPayload {
  id: number,
  lastName: string,
  firstName: string,
  access: any,
  role: "ec" | "liberal" | "partner_admin" | "admin",
  address: AddressPayload | null,
  banks: BankPayload[]
}

export interface ApplicationStore {
  currentUser: UserPayload,
  partner: string
}


//
//
//
//
// export class AppStore {
//   private listeners: FunctionVoid[] = [];
//   private store: ApplicationStore | null = null;
//   private static instance: AppStore | null = null;
//
//
//   public getStore() {
//     return this.store;
//   }
//
//   public subscribe(callback: FunctionVoid): FunctionVoid {
//     this.listeners = [...this.listeners, callback];
//
//     return () => {
//       this.listeners = this.listeners.filter(l => l !== callback);
//     }
//   }
//
//   private emitChange() {
//     for (const listener of this.listeners) {
//       listener();
//     }
//   }
//
//   private init() {
//     sleep(5000).then(() => {
//       this.store = {
//         partner: "limpeed",
//         currentUser: {
//           lastName: "Mouyal",
//           firstName: "Greg",
//           access: null,
//           role: 'ec',
//           id: 1
//         }
//       };
//       this.emitChange();
//     });
//
//   }
//
//   public static getInstance() {
//     if (AppStore.instance === null) {
//       AppStore.instance = new AppStore();
//       AppStore.instance.init();
//     }
//
//     return AppStore.instance;
//   }
//
// }
//
// export function useStore() {
//   const appStore = AppStore.getInstance();
//   const store = useSyncExternalStore(appStore.subscribe.bind(appStore), appStore.getStore.bind(appStore));
//
//   return store;
// }


export class AppSyncStore {
  private listeners: FunctionVoid[] = [];
  /** Seule et unique source de vérité. Remplacée (jamais mutée) à chaque écriture. */
  private state: ApplicationStore | null = null;
  private readonly appHandler: AppHandler;
  private static instance: AppSyncStore | null = null;

  private constructor() {
    // Le DataAccessor racine : tous les handlers enfants dérivent de celui-ci.
    this.appHandler = new AppHandler({
      get: () => this.state as ApplicationStore,
      set: (next: ApplicationStore) => {
        this.state = next;
        this.emitChange();
      },
    });
  }

  /** Snapshot React : nouvelle identité à chaque écriture, donc re-render. */
  public getState = (): ApplicationStore | null => this.state;

  public app = (): AppHandler => this.appHandler;

  public subscribe = (callback: FunctionVoid): FunctionVoid => {
    this.listeners = [...this.listeners, callback];

    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  };

  public emitChange() {
    for (const listener of this.listeners) {
      listener();
    }
  }

  /**
   * Hydratation initiale depuis IndexedDB, via les repositories.
   * Lecture seule : rien ne repart vers la base, les écritures suivantes
   * ne vivent que dans `this.state`.
   */
  private init() {
    loadApplicationStore()
      .then(state => {
        this.state = state;
        this.emitChange();
      })
      .catch((error: unknown) => {
        console.error("Chargement du store impossible", error);
      });
  }

  public static getInstance() {
    if (AppSyncStore.instance === null) {
      AppSyncStore.instance = new AppSyncStore();
      AppSyncStore.instance.init();
    }

    return AppSyncStore.instance;
  }
}

export function useApp(): AppHandler | null {
  const mainStore = AppSyncStore.getInstance();
  // On s'abonne à la DONNÉE (identité qui change) et on renvoie le HANDLER (identité stable).
  const state = useSyncExternalStore(mainStore.subscribe, mainStore.getState);

  return state === null ? null : mainStore.app();
}

