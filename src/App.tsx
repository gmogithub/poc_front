import {Link, Outlet, useRouterState} from "@tanstack/react-router";
import {Landmark, User} from "lucide-react";
import {useApp} from "./store/appSyncStore.ts";

const VERSION_LINKS = [
  {version: "v1", to: "/v1", label: "v1"},
  {version: "v2", to: "/v2", label: "v2"},
] as const;

const SECTION_LINKS = {
  v1: [
    {to: "/v1", label: "Banques", icon: Landmark, exact: true},
    {to: "/v1/profile", label: "Profil", icon: User, exact: false},
  ],
  v2: [
    {to: "/v2", label: "Banques", icon: Landmark, exact: true},
    {to: "/v2/profile", label: "Profil", icon: User, exact: false},
  ],
} as const;

/** Shell de l'application : navigation dépendante de la version courante + slot de route. */
function App() {
  const app = useApp();
  const pathname = useRouterState({select: state => state.location.pathname});
  const currentVersion = pathname.startsWith("/v2") ? "v2" : pathname.startsWith("/v1") ? "v1" : null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-4">
          <Link to="/" className="font-semibold tracking-tight">
            selfmed <span className="text-muted-foreground">/ {app?.get().partner ?? "…"}</span>
          </Link>

          {/* Bascule de version : la donnée affichée est rigoureusement la même. */}
          <div className="flex items-center rounded-md border p-0.5 text-xs">
            {VERSION_LINKS.map(({version, to, label}) => (
              <Link
                key={version}
                to={to}
                className={`rounded px-2 py-1 transition-colors ${currentVersion === version
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground"}`}>
                {label}
              </Link>
            ))}
          </div>

          {currentVersion !== null && (
            <nav className="flex items-center gap-1">
              {SECTION_LINKS[currentVersion].map(({to, label, icon: Icon, exact}) => (
                <Link
                  key={to}
                  to={to}
                  activeOptions={{exact: exact}}
                  className="flex items-center gap-2 rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                  activeProps={{className: "bg-muted text-foreground"}}>
                  <Icon className="size-4"/>
                  {label}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        <Outlet/>
      </main>
    </div>
  );
}

export default App