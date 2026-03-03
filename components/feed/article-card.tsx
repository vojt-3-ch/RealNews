import Image from "next/image";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export type ArticleDTO = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
  publishedAt: string | null;
  sourceName: string;
};

function formatTime(iso: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("cs-CZ", { dateStyle: "medium", timeStyle: "short" });
}

export function ArticleCard({ article, viewMode }: { article: ArticleDTO; viewMode: "grid" | "list" }) {
  const image = article.imageUrl;
  
  return (
    <Link 
      href={`/clanek/${article.slug}`} 
      className="block"
      aria-label={`Číst celý článek: ${article.title}`}
    >
      <Card className="overflow-hidden h-full transition-all duration-200 hover:shadow-lg hover:-translate-y-1 cursor-pointer">
        <div className={viewMode === "list" ? "grid grid-cols-[180px_1fr] gap-0" : ""}>
          <div 
            className={viewMode === "list" ? "relative h-full min-h-[120px]" : "relative aspect-[4/3] w-full"}
            style={{ pointerEvents: "none" }}
          >
            {image ? (
              <Image
                src={image}
                alt=""
                fill
                className="object-cover"
                sizes={viewMode === "list" ? "180px" : "(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw"}
              />
            ) : (
              <div className="h-full w-full bg-muted" />
            )}
          </div>
          <CardContent className={viewMode === "list" ? "p-4" : "space-y-2 p-4"}>
            <div 
              className="line-clamp-2 font-semibold leading-snug tracking-tight"
              style={{ pointerEvents: "none" }}
            >
              {article.title}
            </div>
            {article.subtitle && (
              <p 
                className="line-clamp-2 text-sm text-muted-foreground"
                style={{ pointerEvents: "none" }}
              >
                {article.subtitle}
              </p>
            )}
            <div 
              className="mt-2 flex items-center justify-between gap-3"
              style={{ pointerEvents: "none" }}
            >
              <span className="text-xs text-muted-foreground">{formatTime(article.publishedAt)}</span>
              <Badge variant="muted">TheOnlyRealNews</Badge>
            </div>
          </CardContent>
        </div>
      </Card>
    </Link>
  );
}
