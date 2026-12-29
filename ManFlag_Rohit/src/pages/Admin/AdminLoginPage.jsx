import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Lock, ArrowLeft } from "lucide-react";
import { useAdminAuth } from "../../context/AdminAuthContext";

export default function AdminLoginPage() {
  const { user, loading, login } = useAdminAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!loading && user) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await login(email, password);
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      if (err?.errors) {
        const first = Object.values(err.errors).flat()[0];
        setError(first || err.message || "Invalid credentials.");
      } else {
        setError(err?.message || "Invalid email or password.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060606] text-white flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-md bg-[#0e0e0e] border border-white/12 rounded-3xl p-8 sm:p-10 shadow-2xl">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-full overflow-hidden border border-red-600">
            <img src="/Images/GYM2.png" alt="ManFlag" className="w-full h-full object-cover" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-[0.2em] uppercase">
              <span className="text-red-600">MAN</span>FLAG
            </h1>
            <p className="text-[10px] font-mono uppercase tracking-[0.24em] text-white/45">
              Owner Login
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/55 block mb-2">
              Email Address
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@manflagfitness.com"
              className="w-full bg-black border border-white/15 focus:border-red-600 rounded-xl px-4 py-3 text-sm outline-none transition-colors"
            />
          </div>

          <div>
            <label className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/55 block mb-2">
              Password
            </label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full bg-black border border-white/15 focus:border-red-600 rounded-xl px-4 py-3 text-sm outline-none transition-colors"
            />
          </div>

          {error && (
            <p className="text-xs text-red-400 bg-red-600/10 border border-red-600/30 rounded-xl px-4 py-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white rounded-full py-3.5 text-xs font-bold uppercase tracking-[0.22em] transition-colors disabled:opacity-60 cursor-pointer"
          >
            <Lock size={14} />
            <span>{submitting ? "Signing In..." : "Sign In"}</span>
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-white/10 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs text-white/50 hover:text-white transition-colors"
          >
            <ArrowLeft size={13} />
            <span>Back to ManFlag Fitness</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
