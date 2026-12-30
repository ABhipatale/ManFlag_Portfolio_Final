import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3, ExternalLink, FolderKanban, House, LogOut, Menu, MessageSquare,
  Package, Settings, ShoppingBag, ShoppingCart, Users, Warehouse, X,
} from "lucide-react";
import { useAdminAuth } from "../../context/AdminAuthContext";
import { AdminFeedbackProvider, useFeedback } from "../../context/AdminFeedbackContext";
import { fetchBadges } from "../../api/adminApi";
import { Button } from "./ui";

const POLL_MS = 45000;

/** Call after any change that affects menu counters. */
export const triggerAdminRefresh = () => {
  window.dispatchEvent(new Event("manflag-admin-refresh"));
};

/** Menu counters, plus an alert when a new online order or inquiry arrives while the admin is open. */
function useBadges(navigate) {
  const { notify } = useFeedback();
  const [badges, setBadges] = useState({});
  const seen = useRef(null);

  const refresh = useCallback(() => {
    fetchBadges()
      .then(({ data }) => {
        setBadges(data);
        if (seen.current && data.latest_online_order_id > seen.current.latest_online_order_id) {
          const id = data.latest_online_order_id;
          notify("New online order received", {
            duration: 15000,
            action: { label: "Open", onClick: () => navigate(`/admin/orders?open=${id}`) },
          });
        }
        if (seen.current && data.latest_inquiry_id > seen.current.latest_inquiry_id) {
          notify("New customer inquiry", {
            duration: 15000,
            action: { label: "Open", onClick: () => navigate("/admin/inquiries") },
          });
        }
        seen.current = data;
      })
      .catch(() => {}); // counters are a convenience; the screen itself reports connection problems
  }, [notify, navigate]);

  useEffect(() => {
    refresh();
    const timer = setInterval(() => !document.hidden && refresh(), POLL_MS);
    const onVisible = () => !document.hidden && refresh();
    window.addEventListener("manflag-admin-refresh", refresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener("manflag-admin-refresh", refresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  return badges;
}

const Count = ({ value, active }) =>
  value > 0 ? (
    <span className={`min-w-5 h-5 px-1.5 rounded-full text-[11px] font-bold tabular-nums flex items-center justify-center ${active ? "bg-white text-red-600" : "bg-red-600 text-white"}`}>
      {value > 99 ? "99+" : value}
    </span>
  ) : null;

function AdminShell({ user, onLogout }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const badges = useBadges(navigate);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const openOrders = (badges.pending_orders || 0) + (badges.ready_orders || 0);

  useEffect(() => {
    document.title = `${openOrders > 0 ? `(${openOrders}) ` : ""}ManFlag Admin`;
  }, [openOrders]);

  const groups = [
    [null, [
      ["/admin/dashboard", "Today", House],
      ["/admin/sell", "Sell at counter", ShoppingCart],
      ["/admin/orders", "Orders", ShoppingBag, openOrders],
      ["/admin/inquiries", "Inquiries", MessageSquare, badges.new_inquiries],
    ]],
    ["Shop", [
      ["/admin/products", "Products", Package],
      ["/admin/inventory", "Stock", Warehouse, badges.stock_alerts],
      ["/admin/categories", "Categories", FolderKanban],
    ]],
    ["Business", [
      ["/admin/customers", "Customers", Users],
      ["/admin/reports", "Reports", BarChart3],
      ["/admin/settings", "Settings", Settings],
    ]],
  ];

  const phoneTabs = [
    ["/admin/dashboard", "Today", House],
    ["/admin/orders", "Orders", ShoppingBag, openOrders],
    ["/admin/sell", "Sell", ShoppingCart],
    ["/admin/inventory", "Stock", Warehouse, badges.stock_alerts],
  ];

  const menu = (
    <div className="flex flex-col h-full">
      <div className="pl-5 pr-3 h-16 flex items-center justify-between shrink-0">
        <Link to="/admin/dashboard" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5">
          <img src="/Images/GYM2.png" alt="" className="w-8 h-8 rounded-full object-cover border border-red-600" />
          <span className="text-sm font-extrabold tracking-[0.14em]">
            <span className="text-red-500">MAN</span>FLAG
          </span>
        </Link>
        <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="lg:hidden w-11 h-11 flex items-center justify-center text-white/70 cursor-pointer">
          <X size={20} />
        </button>
      </div>

      <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 pb-4 space-y-5">
        {groups.map(([title, links]) => (
          <div key={title || "main"}>
            {title && <p className="px-3 mb-1 text-xs font-semibold text-white/40">{title}</p>}
            {links.map(([to, label, Icon, count]) => {
              const active = pathname.startsWith(to);
              return (
                <Link
                  key={to}
                  to={to}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center gap-3 min-h-11 px-3 rounded-xl text-sm font-medium transition-colors ${
                    active ? "bg-red-600 text-white" : "text-white/70 hover:bg-white/[0.07] hover:text-white"
                  }`}
                >
                  <Icon size={18} />
                  <span className="flex-1">{label}</span>
                  <Count value={count} active={active} />
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="px-3 py-3 border-t border-white/10 shrink-0">
        <p className="px-3 pb-1 text-xs text-white/50 truncate">Signed in as {user.name}</p>
        <a href="/shop" target="_blank" rel="noreferrer" className="flex items-center gap-3 min-h-11 px-3 rounded-xl text-sm text-white/70 hover:text-white hover:bg-white/[0.07]">
          <ExternalLink size={18} /> View my shop
        </a>
        <button type="button" onClick={onLogout} className="w-full flex items-center gap-3 min-h-11 px-3 rounded-xl text-sm text-white/70 hover:text-white hover:bg-white/[0.07] cursor-pointer">
          <LogOut size={18} /> Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#070707] text-white">
      <aside className="hidden lg:block w-60 border-r border-white/10 bg-[#0b0b0b] fixed inset-y-0 left-0 z-30">{menu}</aside>

      {menuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/75" onClick={() => setMenuOpen(false)}>
          <aside className="w-72 max-w-[85vw] h-full bg-[#0b0b0b] ml-auto border-l border-white/10" onClick={(e) => e.stopPropagation()}>
            {menu}
          </aside>
        </div>
      )}

      <main className="lg:pl-60">
        <div className="p-4 sm:p-6 lg:p-8 pb-28 lg:pb-10 max-w-[1320px] mx-auto">
          <Outlet />
        </div>
      </main>

      {/* Phone: the four daily jobs are always one tap away */}
      <nav aria-label="Main" className="lg:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 bg-[#0d0d0d] border-t border-white/12 pb-[env(safe-area-inset-bottom)]">
        {phoneTabs.map(([to, label, Icon, count]) => {
          const active = pathname.startsWith(to);
          return (
            <Link key={to} to={to} aria-current={active ? "page" : undefined} className={`relative h-16 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${active ? "text-red-500" : "text-white/60"}`}>
              <Icon size={21} />
              {label}
              <span className="absolute top-1.5 left-1/2 ml-2">
                <Count value={count} />
              </span>
            </Link>
          );
        })}
        <button type="button" onClick={() => setMenuOpen(true)} className="relative h-16 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-white/60 cursor-pointer">
          <Menu size={21} />
          More
          <span className="absolute top-1.5 left-1/2 ml-2">
            <Count value={badges.new_inquiries} />
          </span>
        </button>
      </nav>
    </div>
  );
}

export default function AdminLayout() {
  const { user, loading, offline, retry, logout } = useAdminAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070707] text-white/60 flex items-center justify-center text-sm" role="status">
        Opening your shop…
      </div>
    );
  }

  if (!user && offline) {
    return (
      <div role="alert" className="min-h-screen bg-[#070707] text-white flex flex-col items-center justify-center gap-5 p-6 text-center">
        <p className="text-lg font-bold">Cannot reach your shop right now</p>
        <p className="text-sm text-white/60">Check your internet connection. You are still logged in.</p>
        <Button onClick={retry}>Try again</Button>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return (
    <AdminFeedbackProvider>
      <AdminShell
        user={user}
        onLogout={async () => {
          await logout();
          navigate("/admin/login", { replace: true });
        }}
      />
    </AdminFeedbackProvider>
  );
}
