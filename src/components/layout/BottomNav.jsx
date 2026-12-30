import React from "react";
import { NavLink } from "react-router-dom";
import { Clapperboard, Compass, Map, Settings, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { to: "/", label: "בית", icon: Compass },
  { to: "/discover", label: "גלה", icon: Clapperboard },
  { to: "/surprise", label: "הפתעה", icon: Sparkles },
  { to: "/trips", label: "מסלולים", icon: Map },
  { to: "/settings", label: "הגדרות", icon: Settings },
];

export default function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-card/95 backdrop-blur-md">
      <div className={`mx-auto grid w-full max-w-4xl grid-cols-5 items-center px-2 pb-[env(safe-area-inset-bottom)] pt-2`}>
        {ITEMS.map((item) => (
          <NavItem key={item.to} {...item} />
        ))}
      </div>
    </nav>
  );
}

function NavItem({ to, label, icon: Icon }) {
  return (
    <NavLink
      to={to}
      end={to === "/"}
      className={({ isActive }) =>
        cn(
          "relative flex flex-col items-center gap-1 rounded-2xl min-h-12 px-1 py-1.5 text-xs font-medium transition",
          isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon className={cn("h-5 w-5", isActive && "stroke-[2.4]")} />
          {label}
        </>
      )}
    </NavLink>
  );
}