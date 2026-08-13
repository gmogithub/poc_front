import {createRootRoute, createRoute, createRouter, Link} from "@tanstack/react-router";
import App from "./App.tsx";
import {BanksPage} from "./pages/BanksPage.tsx";
import {BankTransactionsPage} from "./pages/BankTransactionsPage.tsx";
import {ProfilePage} from "./pages/ProfilePage.tsx";

/**
 * Routing "code-based" : l'arbre complet tient ici, sans génération de fichier.
 * Passer en file-based (plugin Vite + routeTree.gen.ts) reste possible plus tard.
 */
const rootRoute = createRootRoute({
  component: App,
  notFoundComponent: () => (
    <div className="mx-auto max-w-5xl px-6 py-8 text-sm text-muted-foreground">
      Page introuvable. <Link to="/" className="underline">Retour aux banques</Link>
    </div>
  ),
});

const banksRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: BanksPage,
});

/** `$bankIndex` = position de la banque dans la liste du store. */
const bankTransactionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/banks/$bankIndex",
  component: BankTransactionsPage,
});

const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/profile",
  component: ProfilePage,
});

const routeTree = rootRoute.addChildren([banksRoute, bankTransactionsRoute, profileRoute]);

export const router = createRouter({routeTree});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}