import React from "react";
import { Link, useLocation } from "wouter";
import { Activity, ShieldAlert, RadioTower, Bell, Camera, Menu, X, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/", label: "Dashboard", icon: Activity },
  { href: "/alerts", label: "Active Alerts", icon: ShieldAlert },
  { href: "/cameras", label: "Live Cameras", icon: Camera },
  { href: "/detections", label: "Detections", icon: Flame },
  { href: "/responders", label: "Responders", icon: RadioTower },
  { href: "/notifications", label: "Notifications", icon: Bell },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border transition-transform duration-300 ease-in-out
        ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
      `}>
        <div className="h-16 flex items-center px-4 border-b border-border gap-3">
          <img
            src={`${import.meta.env.BASE_URL}guardian-grid-logo.png`}
            alt="Guardian Grid"
            className="w-10 h-10 object-contain rounded"
          />
          <span className="font-display font-bold text-xl tracking-wide text-foreground">
            Guardian<span className="text-primary">Grid</span>
          </span>
        </div>

        <nav className="p-4 space-y-2">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href} onClick={() => setIsMobileMenuOpen(false)}>
                <span className={`
                  flex items-center px-4 py-3 rounded-xl transition-all duration-200 cursor-pointer
                  ${isActive 
                    ? "bg-primary/10 text-primary font-semibold border border-primary/20 glow-red" 
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"}
                `}>
                  <item.icon className={`w-5 h-5 mr-3 ${isActive ? "text-primary" : ""}`} />
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
        
        <div className="absolute bottom-0 w-full p-4 border-t border-border">
          <div className="bg-secondary rounded-xl p-4 flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-green-500 pulse-ring"></div>
            <div>
              <p className="text-xs font-semibold text-foreground">System Online</p>
              <p className="text-[10px] text-muted-foreground">All sensors active</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        <header className="h-16 flex items-center justify-between px-4 lg:px-8 border-b border-border bg-card/50 backdrop-blur-xl sticky top-0 z-40">
          <Button 
            variant="ghost" 
            size="icon" 
            className="lg:hidden"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X /> : <Menu />}
          </Button>
          
          <div className="flex-1" />
          
          <div className="flex items-center gap-4">
            <Button variant="outline" size="sm" className="hidden sm:flex border-primary/20 text-primary hover:bg-primary/10">
              <ShieldAlert className="w-4 h-4 mr-2" />
              Emergency Override
            </Button>
            <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-primary to-accent border-2 border-background shadow-sm" />
          </div>
        </header>
        
        <div className="flex-1 p-4 lg:p-8 overflow-auto">
          <div className="max-w-7xl mx-auto space-y-8">
            {children}
          </div>
        </div>
      </main>

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </div>
  );
}
