import React, { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { Button, TextField } from "../../components/Admin/ui";
import { useAdminAuth } from "../../context/AdminAuthContext";
import { errorText } from "../../lib/orders";

export default function AdminLoginPage() {
  const { user, loading, login } = useAdminAuth();
  const { state } = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Back to the screen the owner was on when the login expired
  if (!loading && user) return <Navigate to={state?.from || "/admin/dashboard"} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(errorText(err, "Wrong email or password."));
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070707] text-white flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3 mb-8">
          <img src="/Images/GYM2.png" alt="" className="w-12 h-12 rounded-full object-cover border border-red-600" />
          <div>
            <h1 className="text-xl font-extrabold tracking-[0.14em]"><span className="text-red-500">MAN</span>FLAG</h1>
            <p className="text-sm text-white/55">Owner login</p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <TextField label="Email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <div className="relative">
            <TextField label="Password" type={show ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className="absolute right-0 bottom-0 w-11 h-11 flex items-center justify-center text-white/55 hover:text-white cursor-pointer">
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {error && <p role="alert" className="rounded-xl border border-red-500/50 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p>}
          <Button type="submit" size="lg" busy={busy} className="w-full">Log in</Button>
        </form>

        <Link to="/" className="inline-flex items-center gap-2 min-h-11 mt-6 text-sm text-white/55 hover:text-white">
          <ArrowLeft size={16} /> Back to website
        </Link>
      </div>
    </div>
  );
}
