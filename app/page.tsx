import { SiteShell } from "@/components/layout/site-shell";
import { Feed } from "@/components/feed/feed";

export default function HomePage() {
  return (
    <SiteShell>
      <Feed />
    </SiteShell>
  );
}

