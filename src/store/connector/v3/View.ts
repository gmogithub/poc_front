/**
 * Ce que `get()` renvoie en v3 : la donnée elle-même, augmentée de méthodes.
 *
 *   app.currentUser().get().lastName          // accès direct, comme un payload
 *   app.currentUser().get().sync().lastName   // idem, en redemandant la base au passage
 */
export type View<Payload> = Payload & {
  /** Le payload nu, sans les méthodes — pratique pour un spread ou une comparaison. */
  raw: () => Payload;
  /**
   * Déclenche la relecture en base et renvoie la vue COURANTE, tout de suite.
   * IndexedDB est asynchrone : impossible de renvoyer la valeur fraîche de façon
   * synchrone. Quand la relecture aboutit, elle atterrit dans le store, qui
   * notifie React — le composant se re-rend avec la donnée à jour.
   * Pour attendre explicitement, utiliser `syncNow()`.
   */
  sync: () => View<Payload>;
  /** Même chose, mais attendable : `(await view.syncNow()).lastName`. */
  syncNow: () => Promise<View<Payload>>;
};

export interface ViewSource<Payload> {
  /** Relit la tranche en base et l'écrit dans le store. */
  refresh: () => Promise<void>;
  /** Reconstruit la vue depuis le store (après refresh). */
  current: () => View<Payload> | null;
}

export function createView<Payload extends object>(payload: Payload, source: ViewSource<Payload>): View<Payload> {
  const view: View<Payload> = {
    ...payload,
    raw: () => payload,
    sync: () => {
      void source.refresh();

      return view;
    },
    syncNow: async () => {
      await source.refresh();

      return source.current() ?? view;
    },
  };

  return view;
}