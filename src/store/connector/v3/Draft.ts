import type {View} from "./View.ts";

/**
 * Ce que le handler branche derrière un brouillon : où appliquer, comment
 * persister, et comment relire la vue une fois l'écriture faite.
 */
export interface DraftTarget<Payload> {
  apply: (next: Payload) => void;
  persist: (next: Payload) => Promise<void>;
  view: () => View<Payload> | null;
}

/**
 * Brouillon d'écriture : une copie modifiable qui n'existe nulle part tant
 * qu'on ne l'a pas validée.
 *
 *   app.currentUser().draft().set("lastName", "Durand").save()
 *
 * Deux façons de valider, volontairement distinctes :
 *   apply() → store seulement (la base ne bouge pas, comme en v1/v2)
 *   save()  → store PUIS base
 */
export class Draft<Payload extends object> {
  private readonly target: DraftTarget<Payload>;
  private next: Payload;

  public constructor(source: Payload, target: DraftTarget<Payload>) {
    this.target = target;
    this.next = {...source};
  }

  /** `prop` est contraint aux clés du payload, et `value` à leur type. */
  public set<Key extends keyof Payload>(prop: Key, value: Payload[Key]): this {
    this.next = {...this.next, [prop]: value};

    return this;
  }

  public merge(changes: Partial<Payload>): this {
    this.next = {...this.next, ...changes};

    return this;
  }

  /** État du brouillon, avant validation. */
  public value(): Payload {
    return this.next;
  }

  /** Valide dans le store, sans écrire en base. */
  public apply(): View<Payload> | null {
    this.target.apply(this.next);

    return this.target.view();
  }

  /** Valide dans le store, puis écrit en base. */
  public async save(): Promise<View<Payload> | null> {
    this.target.apply(this.next);
    await this.target.persist(this.next);

    return this.target.view();
  }
}