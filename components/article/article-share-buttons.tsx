"use client";

import { Button } from "@/components/ui/button";
import { Copy, Link as LinkIcon } from "lucide-react";
import { toast } from "sonner";

export function ArticleShareButtons() {
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Odkaz zkopírován.");
    } catch {
      toast.error("Kopírování selhalo.");
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" onClick={copyLink}>
        <Copy className="mr-2 h-4 w-4" />
        Kopírovat odkaz
      </Button>
      <Button
        variant="ghost"
        aria-label="Odkaz"
        onClick={copyLink}
        className="hidden md:inline-flex"
      >
        <LinkIcon className="h-4 w-4" />
      </Button>
    </div>
  );
}

