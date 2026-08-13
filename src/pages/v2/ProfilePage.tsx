import {useAppV2} from "@/store/appSyncStore.ts";
import type {UserPayload} from "@/store/appSyncStore.ts";
import {AppLoading} from "@/components/AppLoading.tsx";
import {Badge} from "@/components/ui/badge.tsx";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card.tsx";
import {Separator} from "@/components/ui/separator.tsx";

const ROLE_LABELS: Record<UserPayload["role"], string> = {
  ec: "Expert-comptable",
  liberal: "Professionnel libéral",
  partner_admin: "Admin partenaire",
  admin: "Administrateur",
};

/** v2 : `app.currentUser()` / `app.address()` / `app.banks()`, tout au même niveau. */
export function ProfilePage() {
  const app = useAppV2();

  if (app === null) {
    return <AppLoading/>;
  }

  const user = app.currentUser();
  const address = app.address();
  const banks = app.banks();

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{user.firstName} {user.lastName}</h1>
        <div className="flex items-center gap-2">
          <Badge variant="secondary">{ROLE_LABELS[user.role]}</Badge>
          <span className="text-sm text-muted-foreground">#{user.id}</span>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Adresse</CardTitle>
            <CardDescription>Tranche optionnelle du store</CardDescription>
          </CardHeader>
          <CardContent className="text-sm">
            {address === null
              ? <p className="text-muted-foreground">Aucune adresse renseignée.</p>
              : <address className="not-italic leading-relaxed">
                  {address.street}<br/>
                  {address.zipCode} {address.city}<br/>
                  {address.country}
                </address>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Comptes bancaires</CardTitle>
            <CardDescription>{banks.length} banque{banks.length > 1 ? "s" : ""} rattachée{banks.length > 1 ? "s" : ""}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {banks.map((bank, index) => (
              <div key={bank.iban}>
                {index > 0 && <Separator className="mb-3"/>}
                <div className="font-medium">{bank.label}</div>
                <div className="font-mono text-xs text-muted-foreground">{bank.iban}</div>
                <div className="text-xs text-muted-foreground">{app.transactions(index).length} transaction(s)</div>
              </div>
            ))}
            {banks.length === 0 && <p className="text-muted-foreground">Aucun compte rattaché.</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}