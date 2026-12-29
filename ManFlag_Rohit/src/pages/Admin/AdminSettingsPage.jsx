import React, { useEffect, useState } from "react";
import {
  fetchAdminSettings,
  updateAdminPassword,
  updateAdminProfile,
  updateAdminSettings,
} from "../../api/adminApi";
import { useAdminAuth } from "../../context/AdminAuthContext";

export default function AdminSettingsPage() {
  const { user, setUser } = useAdminAuth();
  const [settings, setSettings] = useState({});
  const [profile, setProfile] = useState({ name: user?.name || "", email: user?.email || "" });
  const [passwords, setPasswords] = useState({
    current_password: "",
    new_password: "",
    new_password_confirmation: "",
  });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    fetchAdminSettings().then((res) => setSettings(res.data || {}));
  }, []);

  const saveSettings = async (e) => {
    e.preventDefault();
    setMsg(""); setErr("");
    try {
      const res = await updateAdminSettings(settings);
      setSettings(res.data);
      setMsg("Store settings saved.");
    } catch (error) {
      setErr(error?.message || "Failed to save settings.");
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setMsg(""); setErr("");
    try {
      const res = await updateAdminProfile(profile);
      setUser(res.user);
      setMsg("Profile updated.");
    } catch (error) {
      setErr(error?.message || "Failed to update profile.");
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setMsg(""); setErr("");
    try {
      await updateAdminPassword(passwords);
      setPasswords({ current_password: "", new_password: "", new_password_confirmation: "" });
      setMsg("Password updated.");
    } catch (error) {
      const first = error?.errors ? Object.values(error.errors).flat()[0] : null;
      setErr(first || error?.message || "Failed to update password.");
    }
  };

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Settings</h1>
        <p className="text-sm text-white/50">Manage pickup location, contact info, preferences, and your login.</p>
      </div>

      {msg && <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-3">{msg}</p>}
      {err && <p className="text-xs text-red-400 bg-red-600/10 border border-red-600/30 rounded-xl px-4 py-3">{err}</p>}

      <form onSubmit={saveSettings} className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-6 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-red-500">Store Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input placeholder="Business Name" value={settings.business_name || ""} onChange={(e) => setSettings((s) => ({ ...s, business_name: e.target.value }))} className="bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" />
          <input placeholder="Opening Hours" value={settings.opening_hours || ""} onChange={(e) => setSettings((s) => ({ ...s, opening_hours: e.target.value }))} className="bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" />
          <input placeholder="Primary Phone" value={settings.contact_number || ""} onChange={(e) => setSettings((s) => ({ ...s, contact_number: e.target.value }))} className="bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" />
          <input placeholder="Secondary Phone" value={settings.secondary_contact_number || ""} onChange={(e) => setSettings((s) => ({ ...s, secondary_contact_number: e.target.value }))} className="bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" />
          <input placeholder="Store Email" value={settings.email || ""} onChange={(e) => setSettings((s) => ({ ...s, email: e.target.value }))} className="bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" />
          <input type="number" placeholder="Default Low Stock Threshold" value={settings.default_low_stock_threshold || "5"} onChange={(e) => setSettings((s) => ({ ...s, default_low_stock_threshold: e.target.value }))} className="bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" />
        </div>
        <textarea rows={2} placeholder="Shop Address" value={settings.shop_address || ""} onChange={(e) => setSettings((s) => ({ ...s, shop_address: e.target.value }))} className="w-full bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" />
        <textarea rows={2} placeholder="Pickup Instructions" value={settings.pickup_instructions || ""} onChange={(e) => setSettings((s) => ({ ...s, pickup_instructions: e.target.value }))} className="w-full bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" />
        <div className="flex flex-wrap gap-6 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={settings.store_visible !== "0"} onChange={(e) => setSettings((s) => ({ ...s, store_visible: e.target.checked ? "1" : "0" }))} className="accent-red-600" />
            Store Visible to Public
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={settings.reserve_stock_on_order !== "0"} onChange={(e) => setSettings((s) => ({ ...s, reserve_stock_on_order: e.target.checked ? "1" : "0" }))} className="accent-red-600" />
            Reserve Stock on Pending Orders
          </label>
        </div>
        <button type="submit" className="bg-red-600 text-white rounded-full px-6 py-2.5 text-xs font-bold uppercase tracking-wider cursor-pointer">
          Save Store Settings
        </button>
      </form>

      <form onSubmit={saveProfile} className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-6 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-red-500">My Profile</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input required placeholder="Name" value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} className="bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" />
          <input required type="email" placeholder="Email" value={profile.email} onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))} className="bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" />
        </div>
        <button type="submit" className="bg-white text-black hover:bg-red-600 hover:text-white rounded-full px-6 py-2.5 text-xs font-bold uppercase tracking-wider cursor-pointer">
          Update Profile
        </button>
      </form>

      <form onSubmit={savePassword} className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-6 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-red-500">Change Password</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input required type="password" placeholder="Current Password" value={passwords.current_password} onChange={(e) => setPasswords((p) => ({ ...p, current_password: e.target.value }))} className="bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" />
          <input required type="password" minLength={8} placeholder="New Password" value={passwords.new_password} onChange={(e) => setPasswords((p) => ({ ...p, new_password: e.target.value }))} className="bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" />
          <input required type="password" minLength={8} placeholder="Confirm New Password" value={passwords.new_password_confirmation} onChange={(e) => setPasswords((p) => ({ ...p, new_password_confirmation: e.target.value }))} className="bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" />
        </div>
        <button type="submit" className="bg-white text-black hover:bg-red-600 hover:text-white rounded-full px-6 py-2.5 text-xs font-bold uppercase tracking-wider cursor-pointer">
          Update Password
        </button>
      </form>
    </div>
  );
}
