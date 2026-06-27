"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Users,
  Receipt,
  FileText,
  Calculator,
  Package,
  UserCog,
  Menu,
  LogOut,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { LiveClock } from "@/components/layout/live-clock";
import { logout } from "@/lib/session-actions";
import type { Profile } from "@/types/db";

type NavItem = { href: string; label: string; icon: React.ElementType; adminOnly?: boolean };

const NAV: NavItem[] = [
  { href: "/clients", label: "Clientes", icon: Users },
  { href: "/tickets", label: "Tickets", icon: Receipt },
  { href: "/bills", label: "Facturas", icon: FileText },
  { href: "/corte", label: "Corte de Caja", icon: Calculator },
  { href: "/products", label: "Productos", icon: Package, adminOnly: true },
  { href: "/users", label: "Usuarios", icon: UserCog, adminOnly: true },
];

function NavLinks({ role, onNavigate }: { role: Profile["role"]; onNavigate?: () => void }) {
  const pathname = usePathname();
  const items = NAV.filter((i) => !i.adminOnly || role === "admin");

  return (
    <nav className="flex flex-col gap-1 p-3">
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-primary text-sidebar-primary-foreground"
                : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2 border-b border-sidebar-border px-5 py-4">
      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <Sparkles className="h-5 w-5" />
      </div>
      <span className="text-lg font-bold">Sparky.CL</span>
    </div>
  );
}

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function AppShell({
  profile,
  children,
}: {
  profile: Profile;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-sidebar md:flex">
        <Brand />
        <div className="flex-1 overflow-y-auto">
          <NavLinks role={profile.role} />
        </div>
        <div className="border-t border-sidebar-border p-3">
          <UserFooter profile={profile} />
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-h-screen flex-col md:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur">
          {/* Mobile menu */}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger render={<Button variant="ghost" size="icon" className="md:hidden" />}>
              <Menu className="h-5 w-5" />
            </SheetTrigger>
            <SheetContent side="left" className="w-64 bg-sidebar p-0">
              <SheetTitle className="sr-only">Navegación</SheetTitle>
              <Brand />
              <NavLinks role={profile.role} onNavigate={() => setOpen(false)} />
              <div className="border-t border-sidebar-border p-3">
                <UserFooter profile={profile} />
              </div>
            </SheetContent>
          </Sheet>

          <div className="ml-auto">
            <LiveClock />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}

function UserFooter({ profile }: { profile: Profile }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar className="h-9 w-9">
        <AvatarFallback className="bg-primary text-primary-foreground text-xs">
          {initials(profile.display_name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{profile.display_name}</p>
        <p className="truncate text-xs capitalize text-muted-foreground">
          {profile.role === "admin" ? "Administrador" : "Empleado"}
        </p>
      </div>
      <form action={logout}>
        <Button variant="ghost" size="icon" type="submit" title="Cerrar sesión">
          <LogOut className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
