import {createRootRoute, createRoute, createRouter, Link} from "@tanstack/react-router";
import App from "./App.tsx";
import {HomePage} from "./pages/HomePage.tsx";
import {BanksPage as BanksPageV1} from "./pages/v1/BanksPage.tsx";
import {BankTransactionsPage as BankTransactionsPageV1} from "./pages/v1/BankTransactionsPage.tsx";
import {ProfilePage as ProfilePageV1} from "./pages/v1/ProfilePage.tsx";
import {BanksPage as BanksPageV2} from "./pages/v2/BanksPage.tsx";
import {BankTransactionsPage as BankTransactionsPageV2} from "./pages/v2/BankTransactionsPage.tsx";
import {ProfilePage as ProfilePageV2} from "./pages/v2/ProfilePage.tsx";

/**
 * Routing "code-based" : l'arbre complet tient ici, sans génération de fichier.
 *
 *   /            choix de la version
 *   /v1/…        écrans branchés sur AppHandler   (handlers imbriqués)
 *   /v2/…        écrans branchés sur AppHandlerV2 (API plate)
 *
 * Les deux sous-arbres affichent les mêmes écrans sur le même store.
 */
const rootRoute = createRootRoute({
  component: App,
  notFoundComponent: () => (
    <div className="mx-auto max-w-5xl px-6 py-8 text-sm text-muted-foreground">
      Page introuvable. <Link to="/" className="underline">Retour à l'accueil</Link>
    </div>
  ),
});

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: HomePage,
});

/* --- v1 : handlers imbriqués ------------------------------------------- */

const v1Route = createRoute({getParentRoute: () => rootRoute, path: "/v1"});

const v1BanksRoute = createRoute({
  getParentRoute: () => v1Route,
  path: "/",
  component: BanksPageV1,
});

/** `$bankIndex` = position de la banque dans la liste du store. */
const v1BankTransactionsRoute = createRoute({
  getParentRoute: () => v1Route,
  path: "banks/$bankIndex",
  component: BankTransactionsPageV1,
});

const v1ProfileRoute = createRoute({
  getParentRoute: () => v1Route,
  path: "profile",
  component: ProfilePageV1,
});

/* --- v2 : API plate ----------------------------------------------------- */

const v2Route = createRoute({getParentRoute: () => rootRoute, path: "/v2"});

const v2BanksRoute = createRoute({
  getParentRoute: () => v2Route,
  path: "/",
  component: BanksPageV2,
});

const v2BankTransactionsRoute = createRoute({
  getParentRoute: () => v2Route,
  path: "banks/$bankIndex",
  component: BankTransactionsPageV2,
});

const v2ProfileRoute = createRoute({
  getParentRoute: () => v2Route,
  path: "profile",
  component: ProfilePageV2,
});

const routeTree = rootRoute.addChildren([
  homeRoute,
  v1Route.addChildren([v1BanksRoute, v1BankTransactionsRoute, v1ProfileRoute]),
  v2Route.addChildren([v2BanksRoute, v2BankTransactionsRoute, v2ProfileRoute]),
]);

export const router = createRouter({routeTree});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}