import { Bell, Check } from "lucide-react";
import { useIssueMutations, useNotificationsQuery } from "../api/hooks";
import { PixelButton, PixelCard } from "../components/ui/PixelPrimitives";

export function NotificationsPage({ onInspect }: { onInspect: (id: number) => void }) {
  const { data: notifications = [], isLoading } = useNotificationsQuery();
  const { markNotificationRead } = useIssueMutations();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
      <div className="flex items-center gap-2">
        <Bell className="w-6 h-6" />
        <h1 className="font-display text-2xl sm:text-3xl font-bold">NOTIFICATIONS &amp; ALERTS</h1>
      </div>

      {isLoading ? (
        <PixelCard tone="white">Loading notifications...</PixelCard>
      ) : notifications.length === 0 ? (
        <PixelCard tone="white">All caught up — no hostel alerts yet.</PixelCard>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <PixelCard
              key={n.id}
              tone={n.is_read ? "cream" : "yellow"}
              className="flex flex-wrap items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] bg-white border border-ink px-2 py-0.5 rounded font-bold">
                    {n.event_type}
                  </span>
                  <span className="text-[11px] font-mono text-ink-soft">
                    {new Date(n.created_at).toLocaleString()}
                  </span>
                </div>
                <div className="font-display text-base font-bold">{n.title}</div>
                <p className="text-sm">{n.message}</p>
              </div>

              <div className="flex items-center gap-2">
                {n.issue_id && (
                  <PixelButton variant="white" size="sm" onClick={() => onInspect(n.issue_id!)}>
                    Inspect #{n.issue_id}
                  </PixelButton>
                )}
                {!n.is_read && (
                  <PixelButton
                    variant="mint"
                    size="sm"
                    onClick={() => markNotificationRead.mutate(n.id)}
                  >
                    <Check className="w-3.5 h-3.5" /> Read
                  </PixelButton>
                )}
              </div>
            </PixelCard>
          ))}
        </div>
      )}
    </div>
  );
}
