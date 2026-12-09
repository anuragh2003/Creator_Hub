import { NavLink } from "react-router-dom";
import { Home, Compass, PlusSquare, Images, Users, MessageCircle, Trophy, Briefcase } from "lucide-react";

const navItems = [
  { to: "/feed", icon: Home, label: "Home Feed" },
  { to: "/explore", icon: Compass, label: "Explore" },
  { to: "/posts/create", icon: PlusSquare, label: "Create Post" },
  { to: "/posts/mine", icon: Images, label: "My Posts" },
  { to: "/social", icon: Users, label: "Community" },
  { to: "/collaborations", icon: Briefcase, label: "Collaborations" },
  { to: "/messages", icon: MessageCircle, label: "Messages" },
  { to: "/challenges", icon: Trophy, label: "Challenges" },
];

const mobileNavItems = navItems.slice(0, 4);

export default function Sidebar() {
  return (
    <>
      <aside className="theme-sidebar fixed bottom-0 left-0 top-16 hidden w-64 overflow-y-auto border-r md:block">
        <nav className="space-y-1 p-4" aria-label="Main navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `theme-sidebar-link flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${isActive ? "active" : ""}`
              }
            >
              <item.icon size={20} />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-[var(--line)] bg-[var(--surface)] px-2 py-2 shadow-[0_-8px_24px_rgba(20,16,36,0.08)] md:hidden"
        aria-label="Mobile main navigation"
      >
        {mobileNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            aria-label={item.label}
            className={({ isActive }) =>
              `flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[10px] font-medium transition-colors ${
                isActive ? "text-[var(--brand)]" : "text-[var(--muted)]"
              }`
            }
          >
            <item.icon size={19} aria-hidden="true" />
            <span className="truncate">{item.label === "Create Post" ? "Create" : item.label.replace("Home Feed", "Home")}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}
