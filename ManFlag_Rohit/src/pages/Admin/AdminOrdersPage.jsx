import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import { fetchAdminOrders } from "../../api/adminApi";
import { OrderPanel, OrderRow, useOrderActions, useOrderFromUrl } from "../../components/Admin/orders";
import { Button, ListState, PageHeader, Pager, SearchInput, Tabs } from "../../components/Admin/ui";
import { useAdminData } from "../../hooks/useAdminData";

export default function AdminOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [openId, setOpenId] = useOrderFromUrl(searchParams, setSearchParams);
  const view = searchParams.get("status") || "open";
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const params = {
    page,
    per_page: 25,
    search,
    ...(view === "due" ? { has_due: 1 } : view === "all" || search ? {} : { order_status: view }),
  };
  const { data, error, loading, reload } = useAdminData(() => fetchAdminOrders(params), JSON.stringify(params), { delay: search ? 250 : 0 });
  const actions = useOrderActions(reload);

  const counts = data?.counts || {};
  const orders = data?.data?.data || [];
  const setView = (next) => {
    setPage(1);
    setSearch("");
    setSearchParams({ status: next }, { replace: true });
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Orders" text="Confirm, pack, then hand over and collect payment.">
        <Button as={Link} to="/admin/sell" icon={ShoppingCart}>New sale</Button>
      </PageHeader>

      <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search name, mobile, order number or product" />

      {!search && (
        <Tabs
          label="Order status"
          value={view}
          onChange={setView}
          options={[
            ["open", "To do", (counts.pending_confirmation || 0) + (counts.confirmed || 0) + (counts.ready_for_pickup || 0)],
            ["pending_confirmation", "New", counts.pending_confirmation],
            ["confirmed", "To pack", counts.confirmed],
            ["ready_for_pickup", "Ready", counts.ready_for_pickup],
            ["due", "Payment due"],
            ["completed", "Completed"],
            ["cancelled", "Cancelled"],
            ["all", "All"],
          ]}
        />
      )}

      <ListState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={orders.length === 0 && (search
          ? { title: "No matching orders", text: "Check the spelling, or search by mobile number." }
          : view === "open"
          ? { title: "All caught up", text: "New online orders will appear here." }
          : { title: "Nothing here yet" })}
      >
        <ul className="space-y-2">
          {orders.map((order) => (
            <OrderRow key={order.id} order={order} actions={actions} onOpen={() => setOpenId(order.id)} />
          ))}
        </ul>
        <Pager page={data?.data} onPage={setPage} />
      </ListState>

      {openId && <OrderPanel key={openId} orderId={openId} onClose={() => setOpenId(null)} onChanged={reload} />}
    </div>
  );
}
