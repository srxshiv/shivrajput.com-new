import { Home } from "@/components/Home";
import { getHomeData } from "@/lib/home-data";

/**
 * Statically rendered and kept fresh two ways: every write in /admin (and a
 * new guestbook note) revalidates this path, and it is rebuilt at most hourly
 * regardless, which covers edits made straight in the database.
 */
export const revalidate = 3600;

export default async function Page() {
  return <Home data={await getHomeData()} />;
}
