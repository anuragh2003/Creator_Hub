import { NavLink } from "react-router-dom";
import { Home, Compass, PlusSquare, Users, MessageCircle, Trophy, Briefcase } from "lucide-react";

const navItems = [
  { to: "/feed", icon: Home, label: "Home Feed" },
  { to: "/explore", icon: Compass, label: "Explore" },
  { to: "/posts/create", icon: PlusSquare, label: "Create Post" },
  { to: "/social", icon: Users, label: "Community" },
  { to: "/collaborations", icon: Briefcase, label: "Collaborations" },
  { to: "/messages", icon: MessageCircle, label: "Messages" },
  { to: "/challenges", icon: Trophy, label: "Challenges" },
];

export default function Sidebar() {
  return (
    <aside className="theme-sidebar fixed bottom-0 left-0 top-16 w-64 overflow-y-auto border-r">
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
  );
}
