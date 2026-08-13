/**
 * Retour possible d'une lecture : « rien à appliquer ».
 * Un symbole, et non `null`, car `null` est une valeur légitime pour certaines
 * tranches (une adresse supprimée en base doit pouvoir se synchroniser).
 */
export const DISCARD = Symbol("discard");

export interface SyncedSlice<Data> {
  read: () => Data;
  write: (next: Data) => void;
}

/**
 * Relit une tranche en base et l'écrit dans le store — SAUF si une écriture
 * locale a eu lieu pendant la lecture.
 *
 * `sync()` ne bloque pas : entre le moment où la lecture part et celui où elle
 * revient, un `draft().save()` peut très bien avoir modifié la même tranche.
 * Appliquer la réponse écraserait alors une donnée plus récente par une plus
 * ancienne. Le store étant remplacé et jamais muté, comparer les références
 * suffit à détecter le cas — et dans le doute, on jette la réponse périmée.
 */
export async function refreshSlice<Data>(
  slice: SyncedSlice<Data>,
  load: (before: Data) => Promise<Data | typeof DISCARD>,
): Promise<void> {
  const before = slice.read();
  const next = await load(before);

  if (next === DISCARD || slice.read() !== before) {
    return;
  }

  slice.write(next);
}