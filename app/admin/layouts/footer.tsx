import React from "react";

export default function AdminFooter() {
  return (
    <footer className="adm-foot">
      <span>&copy; {new Date().getFullYear()} Sociolizy Admin Panel</span>
      <span className="tabular-nums">Panel operasi • Semua sistem beroperasi normal</span>
    </footer>
  );
}
