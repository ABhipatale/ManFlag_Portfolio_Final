import React from "react";
import { Link } from "react-router-dom";
import { Lock } from "lucide-react";
import { useLang } from "../../i18n/LanguageContext";

export default function AdminFooterLink() {
  const { L } = useLang();
  return (
    <Link
      to="/admin/login"
      aria-label={L("Admin login", "ॲडमिन लॉगिन")}
      className="inline-flex items-center gap-2 min-h-11 px-4 rounded-full border border-white/25 font-semibold text-white/80 hover:border-white hover:text-white transition-colors duration-300"
    >
      <Lock size={14} /> {L("Admin", "ॲडमिन")}
    </Link>
  );
}
