import React, { useState } from "react";
import { fetchAdminSettings, updateAdminPassword, updateAdminProfile, updateAdminSettings } from "../../api/adminApi";
import { Button, ListState, PageHeader, Panel, Switch, TextField } from "../../components/Admin/ui";
import { useAdminAuth } from "../../context/AdminAuthContext";
import { useFeedback } from "../../context/AdminFeedbackContext";
import { useAdminData } from "../../hooks/useAdminData";
import { errorText } from "../../lib/orders";

const STORE_FIELDS = ["business_name", "opening_hours", "contact_number", "secondary_contact_number", "email", "shop_address", "pickup_instructions", "default_low_stock_threshold"];
const emptyPasswords = { current_password: "", new_password: "", new_password_confirmation: "" };

function useSave() {
  const { notify, fail } = useFeedback();
  const [busy, setBusy] = useState(false);
  const save = async (request, done) => {
    setBusy(true);
    try {
      const res = await request();
      notify(done);
      return res;
    } catch (err) {
      fail(errorText(err));
      return null;
    } finally {
      setBusy(false);
    }
  };
  return [busy, save];
}

function StoreSettings({ initial }) {
  const { confirm } = useFeedback();
  const [form, setForm] = useState(() => Object.fromEntries(STORE_FIELDS.map((k) => [k, initial[k] ?? ""])));
  const [open, setOpen] = useState(initial.store_visible !== "0");
  const [reserve, setReserve] = useState(initial.reserve_stock_on_order !== "0");
  const [busy, save] = useSave();
  const bind = (name) => ({ value: form[name], onChange: (e) => setForm((f) => ({ ...f, [name]: e.target.value })) });

  const toggleOpen = async (next) => {
    if (!next && !(await confirm({ title: "Close the online shop?", text: "Customers will see that the shop is closed and cannot order. Your other website pages and counter sales keep working.", confirmLabel: "Close online shop", danger: true }))) return;
    if (await save(() => updateAdminSettings({ store_visible: next ? "1" : "0" }), next ? "Online shop is open" : "Online shop is closed")) setOpen(next);
  };
  const toggleReserve = async (next) => {
    if (await save(() => updateAdminSettings({ reserve_stock_on_order: next ? "1" : "0" }), "Saved")) setReserve(next);
  };

  return (
    <>
      <Panel>
        <Switch label={open ? "Online shop is open" : "Online shop is closed"} checked={open} disabled={busy} onChange={toggleOpen} />
        <p className="text-sm text-white/55 mb-3">Close it for holidays or while you update prices.</p>
        <Switch label="Keep stock aside for new online orders" checked={reserve} disabled={busy} onChange={toggleReserve} />
        <p className="text-sm text-white/55">Stops the last piece from being sold twice before you confirm.</p>
      </Panel>

      <Panel title="Shop and pickup details">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save(() => updateAdminSettings(form), "Shop details saved");
          }}
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <TextField label="Shop name" required {...bind("business_name")} />
            <TextField label="Opening hours" {...bind("opening_hours")} />
            <TextField label="Phone" type="tel" hint="Customers use this for WhatsApp and calls" {...bind("contact_number")} />
            <TextField label="Second phone" type="tel" {...bind("secondary_contact_number")} />
            <TextField label="Email" type="email" {...bind("email")} />
            <TextField label="Warn me when stock falls to" type="number" inputMode="numeric" min="0" hint="Used for new products" {...bind("default_low_stock_threshold")} />
          </div>
          <TextField label="Pickup address" multiline rows={2} {...bind("shop_address")} />
          <TextField label="Pickup instructions" multiline rows={2} hint="Shown after a customer places an order" {...bind("pickup_instructions")} />
          <Button type="submit" busy={busy}>Save shop details</Button>
        </form>
      </Panel>
    </>
  );
}

function MyLogin() {
  const { user, setUser } = useAdminAuth();
  const [profile, setProfile] = useState({ name: user.name, email: user.email });
  const [passwords, setPasswords] = useState(emptyPasswords);
  const [profileBusy, saveProfile] = useSave();
  const [passwordBusy, savePassword] = useSave();
  const bindPassword = (name) => ({ type: "password", required: true, value: passwords[name], onChange: (e) => setPasswords((p) => ({ ...p, [name]: e.target.value })) });

  return (
    <>
      <Panel title="My login">
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await saveProfile(() => updateAdminProfile(profile), "Login details saved");
            if (res) setUser(res.user);
          }}
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <TextField label="Your name" required value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} />
            <TextField label="Login email" type="email" required value={profile.email} onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))} />
          </div>
          <Button type="submit" variant="secondary" busy={profileBusy}>Save login details</Button>
        </form>
      </Panel>

      <Panel title="Change password">
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await savePassword(() => updateAdminPassword(passwords), "Password changed. Other devices are signed out.")) setPasswords(emptyPasswords);
          }}
        >
          <div className="grid sm:grid-cols-3 gap-4">
            <TextField label="Current password" autoComplete="current-password" {...bindPassword("current_password")} />
            <TextField label="New password" autoComplete="new-password" minLength={8} hint="At least 8 characters" {...bindPassword("new_password")} />
            <TextField label="New password again" autoComplete="new-password" minLength={8} {...bindPassword("new_password_confirmation")} />
          </div>
          <Button type="submit" variant="secondary" busy={passwordBusy}>Change password</Button>
        </form>
      </Panel>
    </>
  );
}

export default function AdminSettingsPage() {
  const { data, error, loading, reload } = useAdminData(() => fetchAdminSettings().then((r) => r.data));
  return (
    <div className="space-y-4 max-w-3xl">
      <PageHeader title="Settings" />
      <ListState loading={loading} error={error} onRetry={reload}>
        {data && <StoreSettings initial={data} />}
      </ListState>
      <MyLogin />
    </div>
  );
}
