import type { Metadata } from "next";
import AdminPWARegister from "@/components/AdminPWARegister";
import { AdminThemeProvider } from "@/components/admin/AdminThemeContext";
import "./neoxa-admin.css";

export const metadata: Metadata = {
  title: "Admin Panel — Bintarti",
  robots: { index: false, follow: false },
};

const ADMIN_THEME_INIT_SCRIPT = `
(function(){
  try {
    var t = localStorage.getItem('bintarti_admin_theme');
    if (t === 'dark') {
      document.documentElement.dataset.adminTheme = 'dark';
    }
  } catch (e) {}
})();
`;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: ADMIN_THEME_INIT_SCRIPT }} />
      <AdminThemeProvider>
        <AdminPWARegister />
        {children}
      </AdminThemeProvider>
    </>
  );
}
