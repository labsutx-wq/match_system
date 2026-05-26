"use client";
import { useEffect, useState } from "react";
import { Wifi, WifiOff, RefreshCw } from "lucide-react";

export function SyncIndicator() {
  const [online, setOnline] = useState(true);
  const [pending, setPending] = useState(0);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    update();
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    async function checkPending() {
      try {
        const { getPendingSyncCount } = await import("@/lib/offline-db");
        const count = await getPendingSyncCount();
        setPending(count);
      } catch {
        // offline-db not available during SSR
      }
    }
    const interval = setInterval(checkPending, 5000);
    checkPending();
    return () => clearInterval(interval);
  }, []);

  if (online && pending === 0) return null;

  return (
    <div
      className={`fixed top-0 left-0 right-0 z-50 flex items-center justify-center gap-2 py-1 text-xs font-medium text-white ${
        online ? "bg-amber-500" : "bg-red-600"
      }`}
    >
      {online ? (
        <>
          <RefreshCw className="h-3 w-3 animate-spin" />
          Syncing {pending} pending items…
        </>
      ) : (
        <>
          <WifiOff className="h-3 w-3" />
          Offline — scoring continues, will sync when connected
        </>
      )}
    </div>
  );
}
