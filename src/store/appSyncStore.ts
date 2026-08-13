import {useSyncExternalStore} from "react";
import {AppHandler} from "./connector/AppHandler.ts";
import type {DataAccessor} from "./connector/AppHandler.ts";
import {AppHandlerV2} from "./connector/AppHandlerV2.ts";
import {AppHandlerV3} from "./connector/v3/AppHandlerV3.ts";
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
  private readonly appHandlerV2: AppHandlerV2;
  private readonly appHandlerV3: AppHandlerV3;
  private static instance: AppSyncStore | null = null;

  private constructor() {
    // Le DataAccessor racine : tous les handlers enfants dérivent de celui-ci.
    const rootAccessor: DataAccessor<ApplicationStore> = {
      get: () => this.state as ApplicationStore,
      set: (next: ApplicationStore) => {
        this.state = next;
        this.emitChange();
      },
    };

    // Les deux versions du handler partagent le MÊME accessor, donc le même état :
    // une écriture en v2 est visible en v1, et inversement.
    this.appHandler = new AppHandler(rootAccessor);
    this.appHandlerV2 = new AppHandlerV2(rootAccessor);
    this.appHandlerV3 = new AppHandlerV3(rootAccessor);
  }

  /** Snapshot React : nouvelle identité à chaque écriture, donc re-render. */
  public getState = (): ApplicationStore | null => this.state;

  public app = (): AppHandler => this.appHandler;

  public appV2 = (): AppHandlerV2 => this.appHandlerV2;

  public appV3 = (): AppHandlerV3 => this.appHandlerV3;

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

/** Même abonnement, même donnée : seule l'API exposée change. */
export function useAppV2(): AppHandlerV2 | null {
  const mainStore = AppSyncStore.getInstance();
  const state = useSyncExternalStore(mainStore.subscribe, mainStore.getState);

  return state === null ? null : mainStore.appV2();
}

/** Idem, avec les vues (`get()`) et les brouillons (`draft()`) de la v3. */
export function useAppV3(): AppHandlerV3 | null {
  const mainStore = AppSyncStore.getInstance();
  const state = useSyncExternalStore(mainStore.subscribe, mainStore.getState);

  return state === null ? null : mainStore.appV3();
}

