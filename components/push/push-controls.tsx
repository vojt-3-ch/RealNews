"use client";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useSettingsStore } from "@/store/settings";
import { toast } from "sonner";
import { useEffect, useMemo, useState } from "react";

function b64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export function PushControls() {
  const pushEnabled = useSettingsStore((s) => s.pushEnabled);
  const setPushEnabled = useSettingsStore((s) => s.setPushEnabled);

  const [supported, setSupported] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setSupported("serviceWorker" in navigator && "PushManager" in window);
  }, []);

  const publicKey = useMemo(() => process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "", []);

  async function enable() {
    if (!supported) {
      toast.error("Push notifikace nejsou podporované v tomto prohlížeči.");
      return;
    }
    if (!publicKey) {
      toast.error("Chybí NEXT_PUBLIC_VAPID_PUBLIC_KEY.");
      return;
    }

    setBusy(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") throw new Error("Denied");

      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: b64ToUint8Array(publicKey)
      });

      const clientId =
        localStorage.getItem("theonlyrealnews:clientId") ??
        (() => {
          const v = crypto.randomUUID();
          localStorage.setItem("theonlyrealnews:clientId", v);
          return v;
        })();

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ clientId, subscription: sub })
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) throw new Error(json?.error ?? "Subscribe failed");

      setPushEnabled(true);
      toast.success("Notifikace povoleny.");
    } catch {
      toast.error("Nepodařilo se povolit notifikace.");
      setPushEnabled(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-lg border p-3">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Label className="block">Web Push notifikace</Label>
          <p className="mt-1 text-xs text-muted-foreground">
            Nová dávka absurdní „pravdy“, pokud to server umí odeslat.
          </p>
        </div>
        <Switch
          checked={pushEnabled}
          onCheckedChange={(v) => {
            if (v) enable();
            else setPushEnabled(false);
          }}
          disabled={!supported || busy}
          aria-label="Povolit notifikace"
        />
      </div>
      {!supported && (
        <p className="mt-2 text-xs text-muted-foreground">
          Push není dostupný (nebo jsi v dev režimu bez service workeru).
        </p>
      )}
      {pushEnabled && (
        <div className="mt-3">
          <Button
            variant="secondary"
            onClick={() => toast.message("Tip: notifikace se odešlou při server refreshi.")}
          >
            Otestovat
          </Button>
        </div>
      )}
    </div>
  );
}

