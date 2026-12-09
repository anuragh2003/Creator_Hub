import { Outlet } from "react-router-dom";
import Navbar from "../components/common/Navbar";
import Sidebar from "../components/common/Sidebar";

export default function MainLayout() {
  return (
    <div className="theme-shell flex min-h-screen flex-col">
      <Navbar />
      <div className="flex flex-1">
        <Sidebar />
        <main className="mt-16 min-w-0 flex-1 p-4 pb-24 sm:p-6 md:ml-64 md:pb-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
