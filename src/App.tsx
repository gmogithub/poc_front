import {Link, Outlet} from "@tanstack/react-router";
import {Landmark, User} from "lucide-react";
import {useApp} from "./store/appSyncStore.ts";

const NAV_LINKS = [
  {to: "/", label: "Banques", icon: Landmark},
  {to: "/profile", label: "Profil", icon: User},
] as const;

/** Shell de l'application : barre de navigation + slot de route. */
function App() {
  const app = useApp();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b">
        <div className="mx-auto flex max-w-5xl items-center gap-6 px-6 py-4">
          <span className="font-semibold tracking-tight">
            selfmed <span className="text-muted-foreground">/ {app?.get().partner ?? "…"}</span>
          </span>
          <nav className="flex items-center gap-1">
            {NAV_LINKS.map(({to, label, icon: Icon}) => (
              <Link
                key={to}
                to={to}
                activeOptions={{exact: to === "/"}}
                className="flex items-center gap-2 rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                activeProps={{className: "bg-muted text-foreground"}}>
                <Icon className="size-4"/>
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        <Outlet/>
      </main>
    </div>
  );
}

export default App