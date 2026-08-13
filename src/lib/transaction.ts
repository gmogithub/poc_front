import type {TransactionStatus} from "@/store/appSyncStore.ts";

const currencyFormatter = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
});

export function formatAmount(amount: number) {
  return currencyFormatter.format(amount);
}

/** Classes du badge par statut : une seule source de vérité pour toute l'app. */
export const STATUS_STYLES: Record<TransactionStatus, string> = {
  "en cours": "border-amber-300 bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  "traité": "border-emerald-300 bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  "annuler": "border-red-300 bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
};

/** Ordre du cycle de vie, utilisé par le bouton "statut suivant". */
export const STATUS_CYCLE: TransactionStatus[] = ["en cours", "traité", "annuler"];

export function nextStatus(status: TransactionStatus): TransactionStatus {
  const index = STATUS_CYCLE.indexOf(status);

  return STATUS_CYCLE[(index + 1) % STATUS_CYCLE.length];
}