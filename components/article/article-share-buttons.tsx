"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Copy, 
  Link as LinkIcon, 
  Twitter, 
  ExternalLink,
  Share2,
  Check
} from "lucide-react";
import { toast } from "sonner";

export interface ArticleShareButtonsProps {
  title: string;
  slug: string;
  sourceUrl?: string | null;
  toneLevel?: number | null;
}

type HateLevel = "LOW" | "MEDIUM" | "HIGH" | "EXTREME";

function getHateLevel(toneLevel: number | null | undefined): HateLevel {
  if (toneLevel === null || toneLevel === undefined) return "LOW";
  if (toneLevel <= 3) return "LOW";
  if (toneLevel <= 5) return "MEDIUM";
  if (toneLevel <= 7) return "HIGH";
  return "EXTREME";
}

function getHateLevelColor(level: HateLevel): "default" | "secondary" | "outline" | "muted" {
  switch (level) {
    case "LOW":
      return "default"; // green-ish (default primary)
    case "MEDIUM":
      return "secondary"; // yellow-ish
    case "HIGH":
      return "outline"; // orange-ish
    case "EXTREME":
      return "default"; // will add custom red styling
  }
}

export function ArticleShareButtons({
  title,
  slug,
  sourceUrl,
  toneLevel
}: ArticleShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  
  const articleUrl = typeof window !== "undefined" 
    ? window.location.href 
    : `https://theonlyrealnews.cz/clanek/${slug}`;
  
  const hateLevel = getHateLevel(toneLevel);

  async function copyToClipboard() {
    try {
      const textToCopy = `${title}\n${articleUrl}`;
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      toast.success("Zkopírováno!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Kopírování selhalo.");
    }
  }

  function shareToTwitter() {
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(articleUrl)}`;
    window.open(twitterUrl, "_blank", "noopener,noreferrer");
  }

  function openOriginal() {
    if (sourceUrl) {
      window.open(sourceUrl, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Hate Level Badge */}
      {toneLevel !== null && toneLevel !== undefined && (
        <Badge 
          variant={getHateLevelColor(hateLevel)} 
          className={`gap-1 ${hateLevel === "EXTREME" ? "bg-red-600 text-white border-red-600 hover:bg-red-700" : ""}`}
        >
          <span className="text-[10px] uppercase tracking-wider">Hate Level:</span>
          {hateLevel}
        </Badge>
      )}

      {/* Twitter Share Button */}
      <Button 
        variant="outline" 
        size="sm" 
        onClick={shareToTwitter}
        className="gap-1.5 border-[#1DA1F2] text-[#1DA1F2] hover:bg-[#1DA1F2] hover:text-white"
      >
        <Twitter className="h-4 w-4" />
        <span className="hidden sm:inline">Sdílet na X</span>
      </Button>

      {/* Copy Text Button */}
      <Button 
        variant="outline" 
        size="sm" 
        onClick={copyToClipboard}
        className="gap-1.5"
      >
        {copied ? (
          <Check className="h-4 w-4 text-green-500" />
        ) : (
          <Copy className="h-4 w-4" />
        )}
        <span className="hidden sm:inline">
          {copied ? "Zkopírováno" : "Kopírovat text"}
        </span>
      </Button>

      {/* Open Original Button */}
      {sourceUrl && (
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={openOriginal}
          className="gap-1.5"
        >
          <ExternalLink className="h-4 w-4" />
          <span className="hidden sm:inline">Originál</span>
        </Button>
      )}
    </div>
  );
}
