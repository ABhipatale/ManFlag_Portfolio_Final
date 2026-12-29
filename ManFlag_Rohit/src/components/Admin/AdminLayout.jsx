import React, { useCallback, useEffect, useState } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  FolderKanban,
  Warehouse,
  ShoppingCart,
  Users,
  MessageSquare,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from "lucide-react";
import { useAdminAuth } from "../../context/AdminAuthContext";
import { fetchDashboard } from "../../api/adminApi";

export const triggerAdminRefresh = () => {
  window.dispatchEvent(new Event("manflag-admin-refresh"));
};

export default function AdminLayout() {
  const { user, loading, logout } = useAdminAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [badges, setBadges] = useState({
    pendingOrders: 0,
    stockAlerts: 0,
    newInquiries: 0,
  });

  const refreshBadges = useCallback(() => {
    if (!user) return;
    fetchDashboard()
      .then((res) => {
        const s = res?.data?.summary;
        if (!s) return;
        setBadges({
          pendingOrders: Number(s.pending_orders || 0),
          stockAlerts:
            Number(s.low_stock_products || 0) + Number(s.out_of_stock_products || 0),
          newInquiries: Number(s.new_inquiries || 0),
        });
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    refreshBadges();
  }, [refreshBadges, location.pathname]);

  useEffect(() => {
    window.addEventListener("manflag-admin-refresh", refreshBadges);
    return () => window.removeEventListener("manflag-admin-refresh", refreshBadges);
  }, [refreshBadges]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070707] text-white flex items-center justify-center text-sm font-mono uppercase tracking-[0.2em]">
        Loading Dashboard...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  const navGroups = [
    {
      label: null,
      items: [
        { to: "/admin/dashboard", label: "Dashboard", Icon: LayoutDashboard },
      ],
    },
    {
      label: "STORE",
      items: [
        { to: "/admin/products", label: "Products", Icon: Package },
        { to: "/admin/categories", label: "Categories", Icon: FolderKanban },
        {
          to: "/admin/inventory",
          label: "Inventory",
          Icon: Warehouse,
          badge: badges.stockAlerts,
          badgeTone: "bg-amber-500/20 text-amber-300 border-amber-500/30",
        },
      ],
    },
    {
      label: "BUSINESS",
      items: [
        {
          to: "/admin/orders",
          label: "Orders",
          Icon: ShoppingCart,
          badge: badges.pendingOrders,
          badgeTone: "bg-red-600/25 text-red-300 border-red-500/40",
        },
        { to: "/admin/customers", label: "Customers", Icon: Users },
        {
          to: "/admin/inquiries",
          label: "Inquiries",
          Icon: MessageSquare,
          badge: badges.newInquiries,
          badgeTone: "bg-red-600/25 text-red-300 border-red-500/40",
        },
      ],
    },
    {
      label: "ANALYTICS & SETTINGS",
      items: [
        { to: "/admin/reports", label: "Reports", Icon: BarChart3 },
        { to: "/admin/settings", label: "Store & Profile", Icon: Settings },
      ],
    },
  ];

  const handleLogout = async () => {
    await logout();
    navigate("/admin/login", { replace: true });
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between shrink-0">
        <Link to="/admin/dashboard" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full overflow-hidden border border-red-600">
            <img src="/Images/GYM2.png" alt="ManFlag" className="w-full h-full object-cover" />
          </div>
          <div>
            <p className="text-sm font-extrabold tracking-[0.16em] uppercase leading-none">
              <span className="text-red-600">MAN</span>FLAG
            </p>
            <p className="text-[9px] font-mono text-white/45 tracking-[0.2em] uppercase mt-1">
              Store Admin
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden text-white/60 hover:text-white cursor-pointer"
        >
          <X size={20} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3.5 space-y-4">
        {navGroups.map((group, gi) => (
          <div key={gi}>
            {group.label && (
              <p className="px-3 mb-1.5 text-[10px] font-mono tracking-[0.22em] text-white/35">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map(({ to, label, Icon, badge, badgeTone }) => {
                const active = location.pathname.startsWith(to);
                return (
                  <Link
                    key={to}
                    to={to}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors ${
                      active
                        ? "bg-red-600 text-white shadow-[0_6px_18px_rgba(220,38,38,0.28)]"
                        : "text-white/70 hover:bg-white/[0.06] hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon size={16} />
                      <span>{label}</span>
                    </span>
                    {badge > 0 && (
                      <span
                        className={`min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-mono font-bold border flex items-center justify-center ${
                          active
                            ? "bg-white text-red-600 border-white"
                            : badgeTone
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="px-3 py-3 border-t border-white/10 space-y-1 shrink-0">
        <Link
          to="/shop"
          target="_blank"
          className="flex items-center justify-between px-3 py-2 rounded-xl text-xs text-white/65 hover:text-white hover:bg-white/[0.06] transition-colors"
        >
          <span>View Public Shop</span>
          <ExternalLink size={13} />
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] text-white/70 hover:text-red-400 hover:bg-red-600/10 transition-colors cursor-pointer"
        >
          <LogOut size={16} />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#070707] text-white flex">
      {/* DESKTOP SIDEBAR */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-white/10 bg-[#0b0b0b] fixed inset-y-0 left-0 z-30">
        {renderSidebarContent()}
      </aside>

      {/* MOBILE DRAWER */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/75 backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="w-60 h-full bg-[#0b0b0b] border-r border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* MAIN CONTENT */}
      <div className="flex-1 lg:pl-60 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-14 border-b border-white/10 bg-[#090909]/95 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between gap-4 print:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg border border-white/15 text-white/80 cursor-pointer"
          >
            <Menu size={18} />
          </button>

          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-white/50 truncate">
            ManFlag Fitness · Business Manager
          </p>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-white leading-none">{user.name}</p>
              <p className="text-[10px] font-mono text-red-500 uppercase mt-0.5">{user.role}</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center text-xs font-bold uppercase">
              {(user.name || "A").slice(0, 1)}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
