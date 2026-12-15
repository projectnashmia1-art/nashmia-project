import { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  AlertCircle,
  Clock,
  ShieldCheck,
  X,
  Bell,
  Mail,
  Smartphone,
  RefreshCw,
  Send,
  Sliders,
  Ship,
  Sparkles,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  type ShipmentAlert,
  type ShipmentSubscriptionPreferences,
  getShipmentSubscription,
  saveShipmentSubscription,
  fetchShipmentAlertsFromSupabase,
  triggerTestShipmentAlert,
} from "@/lib/tracking-alerts-service";
import type { FullBookingRecord } from "@/lib/supabase-services";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";

interface TrackingAlertsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  movementRef?: string;
  booking?: FullBookingRecord | null;
  initialTab?: "alerts" | "subscribe";
  onSubscribedChange?: (isSubscribed: boolean) => void;
}

export function TrackingAlertsModal({
  open,
  onOpenChange,
  movementRef = "",
  booking,
  initialTab = "alerts",
  onSubscribedChange,
}: TrackingAlertsModalProps) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"alerts" | "subscribe">(initialTab);
  const [alerts, setAlerts] = useState<ShipmentAlert[]>([]);
  const [isLoadingAlerts, setIsLoadingAlerts] = useState(false);
  const [filterType, setFilterType] = useState<"all" | "delay" | "early" | "success" | "info">(
    "all",
  );

  const [prefs, setPrefs] = useState<ShipmentSubscriptionPreferences>(() =>
    getShipmentSubscription(movementRef, user?.email || undefined),
  );
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [selectedTestType, setSelectedTestType] = useState<
    "delay" | "transshipment" | "customs" | "eta"
  >("delay");

  const loadAlerts = useCallback(async () => {
    setIsLoadingAlerts(true);
    try {
      const data = await fetchShipmentAlertsFromSupabase(movementRef, booking);
      setAlerts(data);
    } catch (err) {
      console.warn("[TrackingAlertsModal] Failed fetching alerts:", err);
    } finally {
      setIsLoadingAlerts(false);
    }
  }, [movementRef, booking]);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      const currentPrefs = getShipmentSubscription(movementRef, user?.email || undefined);
      setPrefs(currentPrefs);
      void loadAlerts();
    }
  }, [open, movementRef, initialTab, user?.email, loadAlerts]);

  const handleSavePreferences = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSavingPrefs(true);
    try {
      const res = await saveShipmentSubscription(prefs);
      toast.success(res.message, {
        description: `Channels: ${[
          prefs.inAppToastEnabled ? "In-App Toast" : null,
          prefs.emailEnabled ? `Email (${prefs.emailAddress})` : null,
        ]
          .filter(Boolean)
          .join(" + ")}`,
      });
      if (onSubscribedChange) {
        onSubscribedChange(prefs.inAppToastEnabled || prefs.emailEnabled);
      }
    } catch {
      toast.error("Failed to save subscription preferences");
    } finally {
      setIsSavingPrefs(false);
    }
  };

  const handleTriggerTest = async () => {
    setIsSendingTest(true);
    try {
      const newAlert = await triggerTestShipmentAlert({
        movementRef,
        alertType: selectedTestType,
        prefs,
        booking,
      });
      setAlerts((prev) => [newAlert, ...prev]);
    } catch {
      toast.error("Failed to trigger test alert");
    } finally {
      setIsSendingTest(false);
    }
  };

  const filteredAlerts = alerts.filter((a) => {
    if (filterType === "all") return true;
    return a.type === filterType;
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full sm:max-w-[600px] max-h-[92vh] flex flex-col p-0 overflow-hidden sm:rounded-2xl bg-white dark:bg-[#111318] border border-slate-200 dark:border-white/10 shadow-xl focus:outline-none">
        {/* Modal Header */}
        <div className="p-5 sm:p-6 pb-4 border-b border-slate-100 dark:border-white/[0.08] flex items-start justify-between bg-white dark:bg-[#111318]">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
              <span>Operational Exceptions</span>
              <span>·</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-zinc-200">
                #{movementRef}
              </span>
            </div>
            <DialogTitle className="text-lg sm:text-xl font-semibold text-slate-950 dark:text-zinc-100 mt-1 tracking-tight">
              Shipment Alerts &amp; Subscriptions
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Operational exception stream, transit milestone logs, and notification delivery.
            </DialogDescription>
          </div>

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="size-8 rounded-xl bg-white dark:bg-[#161922] hover:bg-slate-100 dark:hover:bg-white/[0.08] border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-200/80 dark:border-white/10 px-6 bg-white dark:bg-[#111318] gap-6">
          <button
            type="button"
            onClick={() => setActiveTab("alerts")}
            className={cn(
              "py-3 text-xs font-semibold transition-colors relative flex items-center gap-2 cursor-pointer",
              activeTab === "alerts"
                ? "text-slate-950 dark:text-white"
                : "text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200",
            )}
          >
            <Clock className="size-3.5" />
            <span className="tabular-nums">Alerts Feed ({alerts.length})</span>
            {activeTab === "alerts" && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-slate-950 dark:bg-white" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("subscribe")}
            className={cn(
              "py-3 text-xs font-semibold transition-colors relative flex items-center gap-2 cursor-pointer",
              activeTab === "subscribe"
                ? "text-slate-950 dark:text-white"
                : "text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200",
            )}
          >
            <Bell className="size-3.5" />
            <span>Subscribe to Updates</span>
            {(prefs.emailEnabled || prefs.inAppToastEnabled) && (
              <span className="size-1.5 rounded-full bg-emerald-500" />
            )}
            {activeTab === "subscribe" && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-slate-950 dark:bg-white" />
            )}
          </button>
        </div>

        {/* TAB 1: ALERTS STREAM */}
        {activeTab === "alerts" && (
          <div className="bg-white dark:bg-[#0D1017]">
            {/* Filter bar & Sync */}
            <div className="px-6 py-2.5 border-b border-slate-100 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none]">
                {(
                  [
                    { id: "all", label: `All (${alerts.length})` },
                    { id: "delay", label: "Delays" },
                    { id: "early", label: "Expedited" },
                    { id: "success", label: "Customs & VGM" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterType(tab.id)}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer tabular-nums",
                      filterType === tab.id
                        ? "bg-slate-950 dark:bg-white text-white dark:text-slate-950"
                        : "bg-white dark:bg-[#111318] text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] border border-slate-200/80 dark:border-white/10",
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={loadAlerts}
                disabled={isLoadingAlerts}
                className="inline-flex items-center gap-1 text-[11.5px] font-medium text-slate-600 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
                title="Refresh alerts"
              >
                <RefreshCw
                  className={cn(
                    "size-3 text-slate-500 dark:text-zinc-400",
                    isLoadingAlerts && "animate-spin",
                  )}
                />
                <span>{isLoadingAlerts ? "Syncing..." : "Sync"}</span>
              </button>
            </div>

            {/* Alerts List */}
            <div className="p-5 sm:p-6 max-h-[52vh] overflow-y-auto space-y-3 [scrollbar-width:thin]">
              {filteredAlerts.length === 0 ? (
                <div className="text-center py-10">
                  <div className="size-11 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161922] text-slate-400 dark:text-zinc-500 grid place-items-center mx-auto mb-3">
                    <Clock className="size-5" />
                  </div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-zinc-200">
                    No alerts in this category
                  </p>
                  <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1">
                    Vessel schedule and terminal milestone logs are operating normally.
                  </p>
                </div>
              ) : (
                filteredAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="p-4 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5">
                        {alert.type === "delay" && (
                          <span className="grid size-6 place-items-center rounded-lg bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-300 shrink-0 mt-0.5">
                            <AlertCircle className="size-3.5" />
                          </span>
                        )}
                        {alert.type === "early" && (
                          <span className="grid size-6 place-items-center rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 shrink-0 mt-0.5">
                            <Clock className="size-3.5" />
                          </span>
                        )}
                        {alert.type === "success" && (
                          <span className="grid size-6 place-items-center rounded-lg bg-slate-100 dark:bg-white/[0.08] text-slate-700 dark:text-zinc-200 shrink-0 mt-0.5">
                            <ShieldCheck className="size-3.5" />
                          </span>
                        )}
                        {alert.type === "info" && (
                          <span className="grid size-6 place-items-center rounded-lg bg-slate-100 dark:bg-white/[0.08] text-slate-600 dark:text-zinc-300 shrink-0 mt-0.5">
                            <Ship className="size-3.5" />
                          </span>
                        )}
                        <div>
                          <h4 className="text-[13px] font-semibold text-slate-950 dark:text-zinc-100 leading-snug">
                            {alert.title}
                          </h4>
                          {alert.location && (
                            <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                              Location: {alert.location}
                            </span>
                          )}
                        </div>
                      </div>

                      {alert.badge && (
                        <span
                          className={cn(
                            "text-[10px] font-semibold shrink-0 uppercase tracking-wider",
                            alert.badgeType === "orange"
                              ? "text-orange-600 dark:text-orange-400"
                              : alert.badgeType === "green"
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-slate-500 dark:text-zinc-400",
                          )}
                        >
                          {alert.badge}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed pl-8.5">
                      {alert.description}
                    </p>

                    <div className="pl-8.5 pt-1 flex items-center justify-between text-[11px] tabular-nums text-slate-400 dark:text-zinc-500">
                      <span>{alert.timestamp}</span>
                      {alert.source === "supabase_notifications" && (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                          <Check className="size-3" /> Verified
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="p-4 bg-white dark:bg-[#111318] border-t border-slate-100 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setActiveTab("subscribe")}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
              >
                <Sliders className="size-3.5" />
                <span>Configure Alert Channels</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="px-4 py-2 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-medium hover:bg-slate-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: SUBSCRIBE TO STATUS UPDATES */}
        {activeTab === "subscribe" && (
          <form
            onSubmit={handleSavePreferences}
            className="flex flex-col bg-white dark:bg-[#0D1017]"
          >
            <div className="p-5 sm:p-6 max-h-[55vh] overflow-y-auto space-y-5 [scrollbar-width:thin]">
              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  1. Delivery Channels
                </h4>

                <label className="flex items-start justify-between gap-3 p-3.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] hover:bg-slate-50/70 dark:hover:bg-white/[0.03] cursor-pointer transition-colors">
                  <div className="flex items-start gap-3">
                    <div className="size-8 rounded-lg bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-zinc-200 flex items-center justify-center shrink-0 mt-0.5">
                      <Smartphone className="size-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-950 dark:text-zinc-100">
                        In-App Toast Alerts
                      </div>
                      <div className="text-[11.5px] text-slate-500 dark:text-zinc-400 leading-snug">
                        Immediate notification when ETA shifts or vessel milestones log.
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.inAppToastEnabled}
                    onChange={(e) =>
                      setPrefs((p) => ({ ...p, inAppToastEnabled: e.target.checked }))
                    }
                    className="size-4 rounded accent-slate-950 dark:accent-white mt-1 cursor-pointer"
                  />
                </label>

                <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] space-y-3">
                  <label className="flex items-start justify-between gap-3 cursor-pointer">
                    <div className="flex items-start gap-3">
                      <div className="size-8 rounded-lg bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-zinc-200 flex items-center justify-center shrink-0 mt-0.5">
                        <Mail className="size-4" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-950 dark:text-zinc-100">
                          Email Notifications
                        </div>
                        <div className="text-[11.5px] text-slate-500 dark:text-zinc-400 leading-snug">
                          Receive automated operational reports and exception digests.
                        </div>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={prefs.emailEnabled}
                      onChange={(e) => setPrefs((p) => ({ ...p, emailEnabled: e.target.checked }))}
                      className="size-4 rounded accent-slate-950 dark:accent-white mt-1 cursor-pointer"
                    />
                  </label>

                  {prefs.emailEnabled && (
                    <div className="pl-11 pt-1">
                      <label className="block text-[11px] font-medium text-slate-700 dark:text-zinc-300 mb-1">
                        Recipient Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={prefs.emailAddress}
                        onChange={(e) => setPrefs((p) => ({ ...p, emailAddress: e.target.value }))}
                        placeholder="operator@nashmia.com"
                        className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-slate-950 dark:focus:border-white/30"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  2. Tracked Events for #{movementRef}
                </h4>

                <div className="divide-y divide-slate-100 dark:divide-white/[0.06] rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318]">
                  {[
                    {
                      key: "departureDelay" as const,
                      dot: "bg-orange-500",
                      title: "Vessel Departure & Transit Delays",
                      desc: "Schedule adjustments such as weather or berth congestion",
                    },
                    {
                      key: "transshipmentUpdate" as const,
                      dot: "bg-emerald-500",
                      title: "Transshipment & Feeder Hubs",
                      desc: "Intermediate port arrival and feeder connection confirmation",
                    },
                    {
                      key: "portArrivalEta" as const,
                      dot: "bg-sky-500",
                      title: "Port of Discharge ETA Shifts",
                      desc: "Destination ETA changes, pilot boardings, and berthing",
                    },
                    {
                      key: "customsGateInOut" as const,
                      dot: "bg-indigo-500",
                      title: "Customs & Terminal Gate-In / Out",
                      desc: "VGM approval, seal scans, and terminal release",
                    },
                    {
                      key: "aisLivePing" as const,
                      dot: "bg-slate-400",
                      title: "Daily Satellite AIS Pings",
                      desc: "Automated 24h nautical telemetry coordinates and speed",
                    },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between gap-3 p-3.5 hover:bg-slate-50/70 dark:hover:bg-white/[0.03] cursor-pointer text-xs transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={cn("size-1.5 rounded-full shrink-0", item.dot)} />
                        <div>
                          <span className="font-semibold text-slate-900 dark:text-zinc-100">
                            {item.title}
                          </span>
                          <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={prefs.subscribedEvents[item.key]}
                        onChange={(e) =>
                          setPrefs((p) => ({
                            ...p,
                            subscribedEvents: {
                              ...p.subscribedEvents,
                              [item.key]: e.target.checked,
                            },
                          }))
                        }
                        className="size-4 rounded accent-slate-950 dark:accent-white cursor-pointer"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Test Section */}
              <div className="p-4 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-[#111318] space-y-2.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-3.5 text-slate-700 dark:text-zinc-300" />
                  <span className="text-xs font-semibold text-slate-950 dark:text-zinc-100">
                    Test Delivery Pipeline
                  </span>
                </div>
                <p className="text-[11.5px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Trigger a simulated update to verify In-App Toast and Email notifications:
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <select
                    value={selectedTestType}
                    onChange={(e) =>
                      setSelectedTestType(
                        e.target.value as "delay" | "transshipment" | "customs" | "eta",
                      )
                    }
                    className="text-xs px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#161922] font-medium text-slate-700 dark:text-zinc-100 focus:outline-none"
                  >
                    <option value="delay">Weather Delay (+18h)</option>
                    <option value="transshipment">Colombo Hub Connection</option>
                    <option value="customs">Customs &amp; VGM Clearance</option>
                    <option value="eta">Early ETA (-1d)</option>
                  </select>

                  <button
                    type="button"
                    onClick={handleTriggerTest}
                    disabled={isSendingTest}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-medium hover:bg-slate-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Send className="size-3" />
                    <span>{isSendingTest ? "Sending..." : "Send Test Alert"}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 bg-white dark:bg-[#111318] border-t border-slate-100 dark:border-white/[0.08] flex items-center justify-between">
              <button
                type="button"
                onClick={() => setActiveTab("alerts")}
                className="text-xs font-medium text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 transition-colors cursor-pointer"
              >
                ← Back to Alerts
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingPrefs}
                  className="px-4 py-2 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-medium hover:bg-slate-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isSavingPrefs ? (
                    <>
                      <RefreshCw className="size-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Preferences</span>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
export default TrackingAlertsModal;
