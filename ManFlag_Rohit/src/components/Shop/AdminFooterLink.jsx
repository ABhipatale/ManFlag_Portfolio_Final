import React from "react";
import { Link } from "react-router-dom";

export default function AdminFooterLink() {
  return (
    <Link
      to="/admin/login"
      className="text-[10px] font-mono tracking-[0.18em] text-white/30 hover:text-white/65 transition-colors"
    >
      Admin
    </Link>
  );
}
