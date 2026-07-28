import * as React from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  ShieldCheck, 
  LayoutDashboard, 
  FileText, 
  Scale, 
  BarChart4, 
  BookOpen, 
  ActivitySquare
} from "lucide-react";

export function Shell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "Policies", href: "/policies", icon: FileText },
    { name: "PDPA Rules", href: "/rules", icon: Scale },
    { name: "Reports", href: "/reports", icon: BarChart4 },
    { name: "Regulations", href: "/regulations", icon: BookOpen },
    { name: "Run Audit", href: "/audit", icon: ActivitySquare },
  ];

  return (
    <div className="min-h-screen flex w-full bg-background text-foreground">
      {/* Sidebar */}
      <div className="w-64 bg-sidebar border-r border-sidebar-border flex-shrink-0 flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-sidebar-border">
          <ShieldCheck className="h-6 w-6 text-sidebar-primary mr-3" />
          <span className="font-bold text-lg tracking-tight text-sidebar-foreground uppercase font-mono">
            Redline
          </span>
        </div>
        
        <div className="flex-1 py-6 px-3 flex flex-col gap-1 overflow-y-auto">
          <div className="text-xs font-semibold text-sidebar-foreground/50 tracking-widest uppercase mb-2 px-3">
            Compliance Core
          </div>
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link key={item.name} href={item.href} className={cn(
                "flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors",
                isActive 
                  ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                  : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
              )}>
                <item.icon className={cn("h-4 w-4 mr-3", isActive ? "text-sidebar-primary" : "text-sidebar-foreground/50")} />
                {item.name}
              </Link>
            );
          })}
        </div>

        <div className="p-4 border-t border-sidebar-border">
          <div className="flex items-center">
            <div className="w-8 h-8 rounded bg-sidebar-primary/20 flex items-center justify-center text-sidebar-primary font-bold text-xs font-mono border border-sidebar-primary/30">
              CO
            </div>
            <div className="ml-3">
              <div className="text-sm font-medium text-sidebar-foreground">Compliance Officer</div>
              <div className="text-xs text-sidebar-foreground/50 font-mono">Legal Dept</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto overflow-x-hidden relative">
        <div className="fixed top-0 left-64 right-0 h-1 border-b border-border/50 bg-background/95 backdrop-blur z-10 pointer-events-none"></div>
        <div className="flex-1 p-8">
          <div className="max-w-[1400px] mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
