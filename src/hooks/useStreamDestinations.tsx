import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { usePlanLimits } from "@/hooks/usePlanLimits";
import { canAddDestination, canEnableDestination, maxEnabledDestinations } from "@/lib/plan-limits";
import { useUpgradePrompt } from "@/hooks/useUpgradePrompt";

export interface StreamDestination {
  id: string;
  platform: string;
  rtmp_url: string;
  stream_key: string;
  is_enabled: boolean;
  stream_title: string | null;
}

/** CRUD for multistream destinations stored in `platform_streaming_configs`. */
export function useStreamDestinations() {
  const { toast } = useToast();
  const { limits } = usePlanLimits();
  const promptUpgrade = useUpgradePrompt();
  const [destinations, setDestinations] = useState<StreamDestination[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setDestinations([]); return; }
      const { data, error } = await supabase
        .from("platform_streaming_configs")
        .select("id, platform, rtmp_url, stream_key, is_enabled, stream_title")
        .eq("user_id", user.id)
        .order("platform");
      if (error) throw error;
      setDestinations(
        (data ?? []).map((d) => ({ ...d, is_enabled: d.is_enabled ?? false })) as StreamDestination[],
      );
    } catch (err) {
      console.error("[destinations] load failed", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const save = useCallback(
    async (platform: string, rtmpUrl: string, streamKey: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { toast({ title: "Sign in required", variant: "destructive" }); return false; }
      const existing = destinations.find((d) => d.platform === platform);
      if (!existing && !canAddDestination(destinations.length, limits)) {
        promptUpgrade(
          `${limits.label} destination limit reached`,
          `This plan supports up to ${limits.maxDestinations} saved destination${limits.maxDestinations === 1 ? "" : "s"}. Upgrade to add another.`,
        );
        return false;
      }
      // Keep within the plan's simultaneous-destination cap: a new or disabled
      // destination is saved switched off when the cap is already in use.
      const enabledElsewhere = destinations.filter((d) => d.is_enabled && d.id !== existing?.id).length;
      const canEnable = existing?.is_enabled || canEnableDestination(enabledElsewhere, limits);
      const payload = {
        user_id: user.id,
        platform,
        rtmp_url: rtmpUrl.trim(),
        stream_key: streamKey.trim(),
        is_enabled: Boolean(canEnable),
        updated_at: new Date().toISOString(),
      };
      const { error } = existing
        ? await supabase.from("platform_streaming_configs").update(payload).eq("id", existing.id)
        : await supabase.from("platform_streaming_configs").insert(payload);
      if (error) {
        toast({ title: "Could not save destination", description: error.message, variant: "destructive" });
        return false;
      }
      if (canEnable) {
        toast({ title: `${platform} connected` });
      } else {
        promptUpgrade(
          `${platform} saved, switched off`,
          `Your ${limits.label} plan streams to ${maxEnabledDestinations(limits)} destination${maxEnabledDestinations(limits) === 1 ? "" : "s"} at a time. Upgrade to multistream.`,
        );
      }
      await refresh();
      return true;
    },
    [destinations, limits, refresh, toast, promptUpgrade],
  );

  const toggle = useCallback(
    async (id: string, enabled: boolean) => {
      if (enabled) {
        const activeCount = destinations.filter((d) => d.is_enabled).length;
        const alreadyEnabled = destinations.some((d) => d.id === id && d.is_enabled);
        if (!alreadyEnabled && !canEnableDestination(activeCount, limits)) {
          const available = limits.multiPlatform
            ? `up to ${limits.maxDestinations} destinations at once`
            : "one destination at a time";
          promptUpgrade("Upgrade to stream to more destinations", `Your ${limits.label} plan supports ${available}.`);
          return;
        }
      }
      const { error } = await supabase
        .from("platform_streaming_configs")
        .update({ is_enabled: enabled, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) { toast({ title: "Update failed", variant: "destructive" }); return; }
      setDestinations((prev) => prev.map((d) => (d.id === id ? { ...d, is_enabled: enabled } : d)));
    },
    [destinations, limits, toast, promptUpgrade],
  );

  const remove = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("platform_streaming_configs").delete().eq("id", id);
      if (error) { toast({ title: "Remove failed", variant: "destructive" }); return; }
      setDestinations((prev) => prev.filter((d) => d.id !== id));
    },
    [toast],
  );

  /** Turn every configured destination into a live broadcast target. */
  const enableAll = useCallback(async () => {
    const targets = destinations.filter((d) => !d.is_enabled && d.stream_key);
    if (!targets.length) {
      toast({ title: "All destinations already live" });
      return;
    }
    const activeCount = destinations.filter((d) => d.is_enabled).length;
    const availableCount = maxEnabledDestinations(limits) - activeCount;
    if (targets.length > Math.max(0, availableCount)) {
      promptUpgrade(
        "Your plan can't enable all destinations",
        limits.multiPlatform
          ? `Your ${limits.label} plan supports up to ${limits.maxDestinations} destinations at once.`
          : `Your ${limits.label} plan supports one destination at a time. Upgrade for multistreaming.`,
      );
      return;
    }
    const { error } = await supabase
      .from("platform_streaming_configs")
      .update({ is_enabled: true, updated_at: new Date().toISOString() })
      .in("id", targets.map((d) => d.id));
    if (error) {
      toast({ title: "Could not enable destinations", description: error.message, variant: "destructive" });
      return;
    }
    const enabledIds = new Set(targets.map((d) => d.id));
    setDestinations((prev) => prev.map((d) => (enabledIds.has(d.id) ? { ...d, is_enabled: true } : d)));
    toast({ title: `${targets.length} destination${targets.length > 1 ? "s" : ""} enabled` });
  }, [destinations, limits, toast, promptUpgrade]);

  return { destinations, loading, refresh, save, toggle, remove, enableAll };
}
