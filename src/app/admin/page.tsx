import type { Metadata } from "next";
import AdminPanel from "./panel";

export const metadata: Metadata = {
  title: "Portfolio admin · Viren Patidar",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminPanel />;
}
