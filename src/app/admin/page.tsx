import Admin from "@/components/Admin";
import { authConfigured, isAdmin } from "@/lib/auth";
export const metadata = {
  title: "Portfolio Studio",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export default async function AdminPage() {
  return <Admin authenticated={await isAdmin()} configured={authConfigured()} />;
}
