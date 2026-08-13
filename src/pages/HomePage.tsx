import {Link} from "@tanstack/react-router";
import {ArrowRight, GitBranch, Layers} from "lucide-react";
import {Button} from "@/components/ui/button.tsx";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card.tsx";

const VERSIONS = [
  {
    to: "/v1",
    icon: Layers,
    title: "v1 — handlers imbriqués",
    description: "Chaque tranche du store a son handler ; on descend l'arborescence.",
    sample: `app.currentUser()
   .banks().at(0)
   .transactions().at(2)
   .updateStatus("traité")`,
  },
  {
    to: "/v2",
    icon: GitBranch,
    title: "v2 — API plate",
    description: "Tout passe par app ; la profondeur devient un paramètre.",
    sample: `app.updateTransactionStatus(
  0, 2, "traité"
)`,
  },
] as const;

/** Racine : point d'entrée vers les deux versions du handler, branchées sur le même store. */
export function HomePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Deux versions du handler</h1>
        <p className="text-sm text-muted-foreground">
          Même store, même donnée, même écrans — seule l'API d'accès change.
          Une modification faite dans une version est visible dans l'autre.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        {VERSIONS.map(({to, icon: Icon, title, description, sample}) => (
          <Card key={to}>
            <CardHeader>
              <div className="mb-2 flex size-9 items-center justify-center rounded-md bg-muted">
                <Icon className="size-4"/>
              </div>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs leading-relaxed">
                <code>{sample}</code>
              </pre>
              <Button variant="outline" size="sm" className="w-full" render={<Link to={to}/>}>
                Ouvrir {to}
                <ArrowRight className="size-4"/>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}