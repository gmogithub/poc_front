import {Loader2} from "lucide-react";

/** Écran d'attente tant que le store n'a pas reçu sa première donnée. */
export function AppLoading() {
  return (
    <div className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
      <Loader2 className="size-4 animate-spin"/>
      <span>Chargement du store…</span>
    </div>
  );
}