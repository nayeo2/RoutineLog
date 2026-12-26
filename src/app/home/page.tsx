import { HomeScreen } from "@/components/home-screen";
import { requireUser } from "@/lib/supabase/dal";

export default async function HomePage() {
  await requireUser();
  return <HomeScreen />;
}
