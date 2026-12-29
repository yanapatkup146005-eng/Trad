
import Sidebar from "./Sidebar";

interface AppLayoutProps {
  children: React.ReactNode;
}

function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="flex min-h-screen bg-slate-950 text-white">
      <Sidebar />

      <main className="flex-1 min-w-0 p-8">
        {children}
      </main>
    </div>
  );
}

export default AppLayout;
