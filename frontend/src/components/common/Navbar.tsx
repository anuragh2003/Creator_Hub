import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Bell,
  LogOut,
  Palette,
  Search,
  Settings,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "../../modules/auth/context/AuthContext";
import { disconnectSocket } from "../../services/socket";
import ThemeToggle from "./ThemeToggle";

export default function Navbar() {
  const navigate = useNavigate();
  const { status, user, logout } = useAuth();
  const isLoggedIn = Boolean(user) && status !== "unauthenticated";
  const [query, setQuery] = useState("");
  const [logoutError, setLogoutError] = useState("");

  const handleSearch = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && query.trim()) {
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  const handleLogout = async () => {
    try {
      setLogoutError("");
      await logout();
      disconnectSocket();
      navigate("/");
    } catch {
      setLogoutError("Unable to log out. Please try again.");
    }
  };

  return (
    <nav className="theme-navbar fixed left-0 right-0 top-0 z-50 h-16 border-b shadow-sm">
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2 text-inherit no-underline">
          <span className="brand-symbol !h-8 !w-8 !rounded-xl"><Palette size={16} /></span>
          <span className="text-[15px] font-bold tracking-tight">Creators<span className="brand-word-accent"> Hub</span></span>
        </Link>

        <div className="mx-3 hidden max-w-md flex-1 md:block">
          <div className="relative">
            <Search size={16} className="theme-nav-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={handleSearch}
              placeholder="Search creators, posts, challenges..."
              aria-label="Search Creators Hub"
              className="theme-nav-input w-full rounded-full border border-transparent py-2 pl-9 pr-4 text-sm transition-all focus:border-violet-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle className="!min-h-[38px] !w-[38px] !gap-0 !px-0 [&>span]:hidden" />
          {logoutError && <p role="alert" className="text-xs text-[var(--danger)]">{logoutError}</p>}
          {isLoggedIn ? (
            <>
              <button
                type="button"
                aria-label="Notifications"
                className="theme-nav-muted rounded-full p-2 transition-colors hover:bg-[var(--brand-wash)] hover:text-[var(--brand)]"
              >
                <Bell size={20} />
              </button>
              <details className="theme-profile-menu">
                <summary aria-label="Open account menu">
                  {user?.avatarUrl ? <img src={user.avatarUrl} alt="" /> : <UserRound size={19} />}
                  <span className="sr-only">Account menu</span>
                </summary>
                <div className="theme-profile-popover">
                  <p>{user?.displayName ?? "Your studio"}</p>
                  <span>@{user?.username ?? "creator"}</span>
                  <Link to="/profile" onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}>
                    <UserRound size={15} />View profile
                  </Link>
                  <Link to="/profile/edit" onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}>
                    <Settings size={15} />Edit profile
                  </Link>
                  <button type="button" onClick={handleLogout}><LogOut size={15} />Sign out</button>
                </div>
              </details>
            </>
          ) : status === "unauthenticated" ? (
            <>
              <Link to="/login" className="theme-nav-muted text-sm font-medium transition-colors hover:text-[var(--brand)]">
                Sign in
              </Link>
              <Link
                to="/register"
                className="whitespace-nowrap rounded-full bg-[var(--brand-action)] px-3 py-2 text-sm font-semibold text-[var(--brand-action-text)] no-underline transition-colors hover:bg-[var(--brand-action-hover)] sm:px-4"
              >
                <span className="sm:hidden">Join</span>
                <span className="hidden sm:inline">Join the studio</span>
                <ArrowUpRight size={14} className="ml-1 inline" />
              </Link>
            </>
          ) : (
            <span className="theme-nav-muted text-sm" role="status">
              {status === "error" ? "Session temporarily unavailable" : "Checking session…"}
            </span>
          )}
        </div>
      </div>
    </nav>
  );
}
