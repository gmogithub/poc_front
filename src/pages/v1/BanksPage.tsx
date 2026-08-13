import {Link} from "@tanstack/react-router";
import {ArrowRight, Landmark} from "lucide-react";
import {useApp} from "@/store/appSyncStore.ts";
import {AppLoading} from "@/components/AppLoading.tsx";
import {Card, CardAction, CardDescription, CardHeader, CardTitle} from "@/components/ui/card.tsx";
import {Badge} from "@/components/ui/badge.tsx";
import {Button} from "@/components/ui/button.tsx";

/** Page d'accueil : la liste des banques, porte d'entrée vers les transactions. */
export function BanksPage() {
  const app = useApp();

  if (app === null) {
    return <AppLoading/>;
  }

  const banks = app.currentUser().banks().list();

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Mes banques</h1>
        <p className="text-sm text-muted-foreground">
          {banks.length} compte{banks.length > 1 ? "s" : ""} rattaché{banks.length > 1 ? "s" : ""} à {app.currentUser().get().firstName}.
        </p>
      </header>

      {banks.length === 0
        ? <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            Aucune banque rattachée.
          </p>
        : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {banks.map((bank, index) => (
              <Card key={bank.iban} className="transition-colors hover:border-primary/40">
                <CardHeader>
                  <div className="mb-2 flex size-9 items-center justify-center rounded-md bg-muted">
                    <Landmark className="size-4"/>
                  </div>
                  <CardTitle className="flex items-center gap-2">
                    {bank.label}
                    <Badge variant="outline" className="font-mono text-[10px]">{bank.code}</Badge>
                  </CardTitle>
                  <CardDescription className="font-mono text-xs">{bank.iban}</CardDescription>
                  <CardAction>
                    <Badge variant="secondary">{bank.transactions.length} tx</Badge>
                  </CardAction>
                </CardHeader>
                <div className="px-6">
                  {/* L'index est la clé de la banque dans la liste du store. */}
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    render={<Link to="/v1/banks/$bankIndex" params={{bankIndex: String(index)}}/>}>
                    Voir les transactions
                    <ArrowRight className="size-4"/>
                  </Button>
                </div>
              </Card>
            ))}
          </div>}
    </div>
  );
}