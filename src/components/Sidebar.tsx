
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  BookOpen,
  ChartNoAxesCombined,
  CalendarDays,
  NotebookPen,
  Settings,
  TrendingUp,
} from "lucide-react";

const menus = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "My Trades",
    path: "/trades",
    icon: BookOpen,
  },
  {
    name: "Analytics",
    path: "/analytics",
    icon: ChartNoAxesCombined,
  },
  {
    name: "Trading Calendar",
    path: "/calendar",
    icon: CalendarDays,
  },
  {
    name: "Notes",
    path: "/notes",
    icon: NotebookPen,
  },
  {
    name: "Settings",
    path: "/settings",
    icon: Settings,
  },
];

function Sidebar() {
  return (
    <aside className="w-64 min-h-screen bg-slate-950 text-white p-5">

      <div className="flex items-center gap-3 mb-10">
        <TrendingUp className="text-blue-400" size={30} />

        <div>
          <h1 className="text-xl font-bold">
            TradeNote
          </h1>
          <p className="text-xs text-slate-400">
            Trading Journal
          </p>
        </div>
      </div>

      <p className="text-xs text-slate-500 mb-4">
        MENU
      </p>

      <nav className="space-y-2">
        {menus.map((menu) => {
          const Icon = menu.icon;

          return (
            <NavLink
              key={menu.path}
              to={menu.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <Icon size={20} />
              <span>{menu.name}</span>
            </NavLink>
          );
        })}
      </nav>

    </aside>
  );
}

export default Sidebar;
