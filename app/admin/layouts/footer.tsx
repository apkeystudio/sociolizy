import React from "react";

export default function AdminFooter() {
  return (
    <footer className="adm-foot">
      <span>&copy; {new Date().getFullYear()} Sociolizy admin</span>
      <span>Panel operasi</span>
    </footer>
  );
}
