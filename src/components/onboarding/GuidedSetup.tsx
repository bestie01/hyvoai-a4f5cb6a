import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Copy,
  ExternalLink,
  Layers3,
  Link2,
  ListChecks,
  Loader2,
  Mic,
  MonitorUp,
  RefreshCw,
  RotateCcw,
  SkipForward,
  Sparkles,
  Video,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { usePlatformOAuth, type PlatformConnection } from "@/hooks/usePlatformOAuth";
import { useStreamDestinations } from "@/hooks/useStreamDestinations";
import { useToast } from "@/hooks/use-toast";
import {
  DEFAULT_GUIDED_SETUP_PROGRESS,
  GUIDED_SETUP_STEPS,
  clearGuidedSetupProgress,
  readGuidedSetupProgress,
  saveGuidedSetupProgress,
  type GuidedSetupProgress,
  type GuidedSetupStepId,
} from "@/lib/guided-setup";
import {
  getAccountStatus,
  hasConfiguredDestination,
  hasReadyBroadcastTarget,
  isBroadcastSetupReady,
  isConnectionReady,
  type AccountStatus,
} from "@/lib/setup-readiness";
import {
  createEmptyDraft,
  getDraftStream,
  saveDraftStream,
  type DraftStream,
} from "@/lib/draftStream";
import { getOverlayKey, overlayUrl } from "@/lib/overlay";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DestinationsDialog } from "@/components/cockpit/DestinationsDialog";
import { SharkVisual } from "@/components/mascot/SharkVisual";
import { cn } from "@/lib/utils";

interface GuidedSetupProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
}

type DevicePermission = "unknown" | "granted" | "denied" | "unavailable";

const STEP_DETAILS: Record<GuidedSetupStepId, {
  title: string;
  shortTitle: string;
  description: string;
  icon: typeof Link2;
}> = {
  accounts: {
    title: "Connect your streaming accounts",
    shortTitle: "Accounts",
    description: "Link Twitch or YouTube securely. Expired connections need to be renewed before they count as ready.",
    icon: Link2,
  },
  production: {
    title: "Prepare camera, microphone and scenes",
    shortTitle: "Production",
    description: "Check real device access and confirm that at least one scene is saved in your Studio.",
    icon: Video,
  },
  details: {
    title: "Add stream details and destinations",
    shortTitle: "Stream details",
    description: "Save a title and choose where you want to broadcast. You can use a linked account or a saved stream key.",
    icon: ListChecks,
  },
  overlay: {
    title: "Review your optional OBS overlay",
    shortTitle: "Overlay",
    description: "Copy the transparent browser-source link for OBS or Streamlabs. This step is optional and changes nothing automatically.",
    icon: MonitorUp,
  },
  readiness: {
    title: "Review broadcast readiness",
    shortTitle: "Readiness",
    description: "These checks describe your saved configuration only. Hyvo has not started or verified a live broadcast.",
    icon: CheckCircle2,
  },
};

async function queryDevicePermission(device: "camera" | "microphone"): Promise<DevicePermission> {
  if (!navigator.permissions?.query) return "unknown";
  try {
    const result = await navigator.permissions.query({ name: device as PermissionName });
    if (result.state === "granted") return "granted";
    if (result.state === "denied") return "denied";
    return "unknown";
  } catch {
    return "unknown";
  }
}

function permissionLabel(value: DevicePermission) {
  if (value === "granted") return "Access granted";
  if (value === "denied") return "Access blocked";
  if (value === "unavailable") return "Device access unavailable";
  return "Not checked yet";
}

function AccountCard({
  platform,
  connection,
  error,
  loading,
  onConnect,
}: {
  platform: "twitch" | "youtube";
  connection: PlatformConnection | null;
  error: string | null;
  loading: boolean;
  onConnect: () => Promise<void>;
}) {
  const label = platform === "twitch" ? "Twitch" : "YouTube";
  const status = getAccountStatus(connection, error);
  const copy: Record<AccountStatus, string> = {
    connected: connection?.username ? `Connected as ${connection.username}` : "Connected and ready to use",
    not_connected: "Not connected",
    error: error ?? "Connection needs attention",
    expired: "Session expired — reconnect to continue",
  };
  const statusColor = status === "connected"
    ? "text-success"
    : status === "expired"
      ? "text-warning"
      : status === "error"
        ? "text-destructive"
        : "text-muted-foreground";

  return (
    <div className="rounded-xl border border-border/60 bg-card/50 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-foreground">{label}</span>
            <Badge variant="outline" className={cn("capitalize", statusColor)}>
              {status.replace("_", " ")}
            </Badge>
          </div>
          <p className={cn("mt-2 text-sm", statusColor)} role={status === "error" ? "alert" : undefined}>
            {copy[status]}
          </p>
        </div>
        {status === "connected" ? <CheckCircle2 className="h-5 w-5 shrink-0 text-success" /> : <Link2 className="h-5 w-5 shrink-0 text-muted-foreground" />}
      </div>
      <Button
        type="button"
        variant={status === "connected" ? "ghost" : "outline"}
        size="sm"
        className="mt-3 min-h-10"
        disabled={loading}
        onClick={() => void onConnect()}
      >
        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {status === "not_connected" ? `Connect ${label}` : status === "error" ? `Try ${label} again` : `Reconnect ${label}`}
      </Button>
    </div>
  );
}

function ReadinessRow({ ready, children }: { ready: boolean; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border/50 bg-card/40 px-3 py-2.5 text-sm">
      {ready
        ? <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
        : <CircleAlert className="h-4 w-4 shrink-0 text-warning" />}
      <span className="text-foreground">{children}</span>
      <span className={cn("ml-auto text-xs", ready ? "text-success" : "text-muted-foreground")}>
        {ready ? "Ready" : "Needs attention"}
      </span>
    </div>
  );
}

/** Resumable first-stream guide backed only by real saved configuration and permissions. */
export function GuidedSetup({ open, onOpenChange, onComplete }: GuidedSetupProps) {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { user } = useAuth();
  const { toast } = useToast();
  const {
    twitchConnection,
    youtubeConnection,
    connectionErrors,
    isLoading: connectionsLoading,
    connectTwitch,
    connectYouTube,
    refreshConnections,
  } = usePlatformOAuth();
  const { destinations, loading: destinationsLoading, refresh: refreshDestinations } = useStreamDestinations();

  const [progress, setProgress] = useState<GuidedSetupProgress>(DEFAULT_GUIDED_SETUP_PROGRESS);
  const [draft, setDraft] = useState<DraftStream>(() => getDraftStream() ?? createEmptyDraft());
  const [camera, setCamera] = useState<DevicePermission>("unknown");
  const [microphone, setMicrophone] = useState<DevicePermission>("unknown");
  const [checkingDevices, setCheckingDevices] = useState(false);
  const [deviceError, setDeviceError] = useState<string | null>(null);
  const [sceneCount, setSceneCount] = useState<number | null>(null);
  const [sceneError, setSceneError] = useState<string | null>(null);
  const [destinationsOpen, setDestinationsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [finished, setFinished] = useState(false);

  const activeStepId = GUIDED_SETUP_STEPS[progress.activeStep];
  const activeDetail = STEP_DETAILS[activeStepId];
  const ActiveIcon = activeDetail.icon;

  const updateProgress = useCallback((patch: Partial<GuidedSetupProgress>) => {
    setProgress((current) => {
      const next = { ...current, ...patch };
      if (user) saveGuidedSetupProgress(user.id, next);
      return next;
    });
  }, [user]);

  const loadScenes = useCallback(async () => {
    if (!user) {
      setSceneCount(0);
      return;
    }
    setSceneError(null);
    const { count, error } = await supabase
      .from("stream_scenes")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);
    if (error) {
      setSceneCount(null);
      setSceneError("Saved scenes could not be checked. Open Studio or try again.");
      return;
    }
    setSceneCount(count ?? 0);
  }, [user]);

  useEffect(() => {
    if (!open || !user) return;
    setProgress(readGuidedSetupProgress(user.id));
    setDraft(getDraftStream() ?? createEmptyDraft());
    setFinished(false);
    void loadScenes();
    void refreshDestinations();

    let active = true;
    void Promise.all([queryDevicePermission("camera"), queryDevicePermission("microphone")]).then(([cameraState, microphoneState]) => {
      if (!active) return;
      setCamera(cameraState);
      setMicrophone(microphoneState);
    });
    return () => { active = false; };
  }, [open, user, loadScenes, refreshDestinations]);

  const checkDevices = async () => {
    setCheckingDevices(true);
    setDeviceError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamera("unavailable");
      setMicrophone("unavailable");
      setDeviceError("This browser cannot check camera and microphone access. Open the desktop Studio to configure devices.");
      setCheckingDevices(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      stream.getTracks().forEach((track) => track.stop());
      setCamera("granted");
      setMicrophone("granted");
    } catch {
      const [cameraState, microphoneState] = await Promise.all([
        queryDevicePermission("camera"),
        queryDevicePermission("microphone"),
      ]);
      setCamera(cameraState === "unknown" ? "denied" : cameraState);
      setMicrophone(microphoneState === "unknown" ? "denied" : microphoneState);
      setDeviceError("Camera or microphone access was not granted. No device is being used by this checklist.");
    } finally {
      setCheckingDevices(false);
    }
  };

  const updateDraft = (patch: Partial<DraftStream>) => {
    setDraft((current) => {
      const next = { ...current, ...patch };
      saveDraftStream(next);
      return next;
    });
  };

  const goToStep = (index: number) => {
    setFinished(false);
    updateProgress({ activeStep: Math.max(0, Math.min(GUIDED_SETUP_STEPS.length - 1, index)) });
  };

  const skipStep = () => {
    const skipped = progress.skipped.includes(activeStepId)
      ? progress.skipped
      : [...progress.skipped, activeStepId];
    goToStep(progress.activeStep + 1);
    updateProgress({ skipped });
  };

  const accountReady = isConnectionReady(twitchConnection) || isConnectionReady(youtubeConnection);
  const configuredDestination = hasConfiguredDestination(destinations);
  const hasTarget = hasReadyBroadcastTarget(destinations, twitchConnection, youtubeConnection);
  const productionReady = camera === "granted" && microphone === "granted" && Boolean(sceneCount && sceneCount > 0);
  const detailsReady = draft.title.trim().length > 0 && (accountReady || configuredDestination);
  const broadcastReady = isBroadcastSetupReady({
    hasTarget,
    cameraGranted: camera === "granted",
    microphoneGranted: microphone === "granted",
    savedSceneCount: sceneCount ?? 0,
    streamTitle: draft.title,
  });

  const stepReady: Record<GuidedSetupStepId, boolean> = {
    accounts: accountReady,
    production: productionReady,
    details: detailsReady,
    overlay: progress.overlayReviewed,
    readiness: broadcastReady,
  };
  const reviewedCount = GUIDED_SETUP_STEPS.filter((id) => stepReady[id] || progress.skipped.includes(id)).length;
  const overlayLink = useMemo(() => overlayUrl(getOverlayKey()), []);

  const copyOverlayLink = async () => {
    try {
      await navigator.clipboard.writeText(overlayLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast({ title: "Could not copy the link", description: "Select and copy the browser-source link manually.", variant: "destructive" });
    }
  };

  const close = () => {
    updateProgress({ compact: true });
    if (finished) onComplete();
    onOpenChange(false);
  };

  const openStudio = () => {
    if (finished) onComplete();
    onOpenChange(false);
    navigate("/studio");
  };

  const restartGuide = () => {
    if (user) clearGuidedSetupProgress(user.id);
    setProgress({ ...DEFAULT_GUIDED_SETUP_PROGRESS });
    setFinished(false);
  };

  const transition = reduceMotion ? { duration: 0 } : { duration: 0.18 };

  return (
    <>
      <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) close(); else onOpenChange(true); }}>
        <DialogContent className="flex h-[92dvh] max-h-[860px] max-w-5xl flex-col gap-0 overflow-hidden border-accent/25 bg-background/95 p-0 backdrop-blur-3xl md:h-[min(780px,92dvh)]">
          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
            <aside className="shrink-0 border-b border-accent/20 bg-card/35 p-4 md:flex md:w-60 md:flex-col md:border-b-0 md:border-r">
              <div className="mb-4 hidden items-center gap-3 md:flex">
                <SharkVisual mood={finished ? "celebrate" : "idle"} size="sm" />
                <div>
                  <p className="font-display text-sm font-semibold">First-stream guide</p>
                  <p className="text-xs text-muted-foreground">Saved automatically</p>
                </div>
              </div>
              <nav aria-label="Guided setup steps" className="flex gap-2 overflow-x-auto pb-1 md:flex-1 md:flex-col md:overflow-visible">
                {GUIDED_SETUP_STEPS.map((id, index) => {
                  const detail = STEP_DETAILS[id];
                  const Icon = detail.icon;
                  const selected = index === progress.activeStep;
                  const ready = stepReady[id];
                  const skipped = progress.skipped.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => goToStep(index)}
                      aria-current={selected ? "step" : undefined}
                      className={cn(
                        "flex min-h-11 min-w-[150px] items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-w-0",
                        selected ? "border-accent/45 bg-accent/10 text-foreground" : "border-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                      )}
                    >
                      <Icon className={cn("h-4 w-4 shrink-0", selected && "text-accent")} />
                      <span className="flex-1">{detail.shortTitle}</span>
                      {ready && <Check className="h-4 w-4 shrink-0 text-success" aria-label="Ready" />}
                      {!ready && skipped && <span className="text-[10px] uppercase text-muted-foreground">Skipped</span>}
                    </button>
                  );
                })}
              </nav>
              <Button type="button" variant="ghost" size="sm" onClick={restartGuide} className="mt-3 hidden min-h-10 justify-start text-muted-foreground md:flex">
                <RotateCcw className="mr-2 h-3.5 w-3.5" /> Restart checklist
              </Button>
            </aside>

            <section className="flex min-h-0 flex-1 flex-col">
              <DialogHeader className="shrink-0 border-b border-border/50 px-5 py-4 pr-12 text-left sm:px-7">
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-accent/30 bg-accent/10">
                    <ActiveIcon className="h-5 w-5 text-accent" />
                  </div>
                  <div>
                    <DialogTitle>{finished ? "Your setup guide is complete" : activeDetail.title}</DialogTitle>
                    <DialogDescription className="mt-1">
                      {finished ? "Your checklist is saved. Finishing the guide does not start a stream." : activeDetail.description}
                    </DialogDescription>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <Progress value={(reviewedCount / GUIDED_SETUP_STEPS.length) * 100} className="h-1.5" aria-label={`${reviewedCount} of ${GUIDED_SETUP_STEPS.length} setup steps ready or skipped`} />
                  <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{reviewedCount}/{GUIDED_SETUP_STEPS.length}</span>
                </div>
              </DialogHeader>

              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={finished ? "finished" : activeStepId}
                    initial={reduceMotion ? false : { opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, x: -12 }}
                    transition={transition}
                  >
                    {finished ? (
                      <div className="mx-auto flex max-w-xl flex-col items-center py-3 text-center">
                        <SharkVisual mood="celebrate" size="hero" />
                        <Badge variant="outline" className="mt-2 border-success/40 text-success">Guide complete</Badge>
                        <h3 className="mt-4 font-display text-2xl font-semibold">
                          {broadcastReady ? "Broadcast setup checks passed" : "Not broadcast ready yet"}
                        </h3>
                        <p className="mt-3 text-sm text-muted-foreground">
                          {broadcastReady
                            ? "Your saved configuration passes the checklist. Open Studio to review everything and choose when to start."
                            : "You can finish the guide with incomplete or skipped steps. Return anytime to resolve the remaining checks."}
                        </p>
                        <p className="mt-3 rounded-lg border border-border/60 bg-card/50 px-4 py-2 text-xs text-muted-foreground">
                          No broadcast is live, and this checklist has not tested delivery to Twitch, YouTube or any RTMP service.
                        </p>
                        <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
                          <Button type="button" onClick={openStudio} className="min-h-11">
                            Open Studio <ExternalLink className="ml-2 h-4 w-4" />
                          </Button>
                          <Button type="button" variant="outline" onClick={close} className="min-h-11">Back to dashboard</Button>
                        </div>
                      </div>
                    ) : activeStepId === "accounts" ? (
                      <div className="space-y-4">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <AccountCard platform="twitch" connection={twitchConnection} error={connectionErrors.twitch} loading={connectionsLoading} onConnect={connectTwitch} />
                          <AccountCard platform="youtube" connection={youtubeConnection} error={connectionErrors.youtube} loading={connectionsLoading} onConnect={connectYouTube} />
                        </div>
                        <div className="flex flex-col gap-3 rounded-xl border border-border/50 bg-card/35 p-4 sm:flex-row sm:items-center">
                          <p className="flex-1 text-sm text-muted-foreground">Using Kick or another RTMP service? Add it in Stream details. You can also skip account linking and return later.</p>
                          <Button type="button" variant="ghost" size="sm" className="min-h-10 shrink-0" disabled={connectionsLoading} onClick={() => void refreshConnections()}>
                            <RefreshCw className={cn("mr-2 h-4 w-4", connectionsLoading && "animate-spin")} /> Refresh status
                          </Button>
                        </div>
                      </div>
                    ) : activeStepId === "production" ? (
                      <div className="space-y-4">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="rounded-xl border border-border/60 bg-card/50 p-4">
                            <Camera className="h-5 w-5 text-accent" />
                            <p className="mt-3 font-medium">Camera</p>
                            <p className={cn("mt-1 text-sm", camera === "granted" ? "text-success" : camera === "denied" ? "text-warning" : "text-muted-foreground")}>{permissionLabel(camera)}</p>
                          </div>
                          <div className="rounded-xl border border-border/60 bg-card/50 p-4">
                            <Mic className="h-5 w-5 text-accent" />
                            <p className="mt-3 font-medium">Microphone</p>
                            <p className={cn("mt-1 text-sm", microphone === "granted" ? "text-success" : microphone === "denied" ? "text-warning" : "text-muted-foreground")}>{permissionLabel(microphone)}</p>
                          </div>
                        </div>
                        {deviceError && <p role="alert" className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-warning">{deviceError}</p>}
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <Button type="button" variant="outline" onClick={() => void checkDevices()} disabled={checkingDevices} className="min-h-11">
                            {checkingDevices ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Video className="mr-2 h-4 w-4" />}
                            Check camera & microphone
                          </Button>
                          <Button type="button" variant="ghost" onClick={() => navigate("/studio")} className="min-h-11">Configure in Studio <ExternalLink className="ml-2 h-4 w-4" /></Button>
                        </div>
                        <div className="rounded-xl border border-border/60 bg-card/50 p-4">
                          <div className="flex items-start gap-3">
                            <Layers3 className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                            <div className="min-w-0 flex-1">
                              <p className="font-medium">Saved Studio scenes</p>
                              <p className="mt-1 text-sm text-muted-foreground">
                                {sceneError ?? (sceneCount === null ? "Checking saved scenes…" : sceneCount > 0 ? `${sceneCount} saved scene${sceneCount === 1 ? "" : "s"} found.` : "No saved scenes found. Default preview scenes do not count.")}
                              </p>
                            </div>
                            <Button type="button" variant="ghost" size="icon" aria-label="Refresh saved scene status" onClick={() => void loadScenes()} className="h-10 w-10 shrink-0">
                              <RefreshCw className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : activeStepId === "details" ? (
                      <div className="space-y-4">
                        <div className="grid gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="guided-stream-title">Stream title</Label>
                            <Input id="guided-stream-title" value={draft.title} onChange={(event) => updateDraft({ title: event.target.value })} placeholder="What are you streaming today?" className="min-h-11" />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="guided-stream-description">Description <span className="text-muted-foreground">(optional)</span></Label>
                            <Textarea id="guided-stream-description" value={draft.description} onChange={(event) => updateDraft({ description: event.target.value })} placeholder="Tell viewers what to expect." rows={3} />
                          </div>
                        </div>
                        <div className="rounded-xl border border-border/60 bg-card/50 p-4">
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <div className="flex-1">
                              <p className="font-medium">Streaming destinations</p>
                              <p className="mt-1 text-sm text-muted-foreground">
                                {destinationsLoading ? "Checking saved destinations…" : configuredDestination ? `${destinations.filter((destination) => destination.stream_key?.trim()).length} saved with a key · ${destinations.filter((destination) => destination.is_enabled && destination.stream_key?.trim()).length} enabled for broadcast` : accountReady ? "A linked Twitch or YouTube account can be used." : "No saved stream keys yet."}
                              </p>
                            </div>
                            <Button type="button" variant="outline" onClick={() => setDestinationsOpen(true)} className="min-h-11 shrink-0">Manage destinations</Button>
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground">Details are saved as your existing stream draft. Enabled means configured as a target—not currently live.</p>
                      </div>
                    ) : activeStepId === "overlay" ? (
                      <div className="space-y-4">
                        <div className="rounded-xl border border-accent/25 bg-accent/5 p-4">
                          <div className="flex items-start gap-3">
                            <MonitorUp className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                            <div>
                              <p className="font-medium">Transparent co-pilot overlay</p>
                              <p className="mt-1 text-sm text-muted-foreground">Add this as a 1920×1080 Browser Source. The page stays transparent and never includes the shark or desktop controls.</p>
                            </div>
                          </div>
                          <Label htmlFor="guided-overlay-url" className="mt-4 block text-xs">Browser-source URL</Label>
                          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                            <Input id="guided-overlay-url" readOnly value={overlayLink} onFocus={(event) => event.currentTarget.select()} className="min-h-11 font-mono text-xs" />
                            <Button type="button" variant="outline" onClick={() => void copyOverlayLink()} className="min-h-11 shrink-0">
                              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}{copied ? "Copied" : "Copy link"}
                            </Button>
                          </div>
                        </div>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <Button type="button" variant="ghost" onClick={() => window.open(overlayLink, "_blank", "noopener,noreferrer")} className="min-h-11">Preview overlay <ExternalLink className="ml-2 h-4 w-4" /></Button>
                          <Button type="button" variant={progress.overlayReviewed ? "secondary" : "outline"} onClick={() => updateProgress({ overlayReviewed: !progress.overlayReviewed })} className="min-h-11">
                            <Check className="mr-2 h-4 w-4" />{progress.overlayReviewed ? "Overlay reviewed" : "Mark overlay reviewed"}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="grid gap-2">
                          <ReadinessRow ready={hasTarget}>At least one unexpired account or enabled stream-key destination</ReadinessRow>
                          <ReadinessRow ready={camera === "granted" && microphone === "granted"}>Camera and microphone access</ReadinessRow>
                          <ReadinessRow ready={Boolean(sceneCount && sceneCount > 0)}>At least one saved Studio scene</ReadinessRow>
                          <ReadinessRow ready={draft.title.trim().length > 0}>A saved stream title</ReadinessRow>
                        </div>
                        <div className={cn("rounded-xl border p-4", broadcastReady ? "border-success/35 bg-success/5" : "border-warning/30 bg-warning/5")}>
                          <div className="flex items-center gap-2">
                            {broadcastReady ? <CheckCircle2 className="h-5 w-5 text-success" /> : <CircleAlert className="h-5 w-5 text-warning" />}
                            <p className="font-medium">{broadcastReady ? "Broadcast configuration ready" : "Broadcast configuration incomplete"}</p>
                          </div>
                          <p className="mt-2 text-sm text-muted-foreground">
                            {broadcastReady ? "Open Studio to review your sources and decide when to go live." : "Finish the guide anyway, or go back to resolve the checks above. Skipped items never count as ready."}
                          </p>
                          <p className="mt-2 text-xs font-medium text-foreground">Offline · Hyvo has not started a broadcast.</p>
                        </div>
                        <Button type="button" variant="outline" onClick={() => navigate("/studio")} className="min-h-11">Review in Studio <ExternalLink className="ml-2 h-4 w-4" /></Button>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              {!finished && (
                <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border/50 px-5 py-4 sm:px-7">
                  <Button type="button" variant="ghost" onClick={() => goToStep(progress.activeStep - 1)} disabled={progress.activeStep === 0} className="min-h-11">
                    <ChevronLeft className="mr-1 h-4 w-4" /> Back
                  </Button>
                  <div className="flex items-center gap-2">
                    {progress.activeStep < GUIDED_SETUP_STEPS.length - 1 && (
                      <Button type="button" variant="ghost" onClick={skipStep} className="min-h-11 text-muted-foreground">
                        <SkipForward className="mr-1 h-4 w-4" /> Skip for now
                      </Button>
                    )}
                    <Button type="button" onClick={() => progress.activeStep === GUIDED_SETUP_STEPS.length - 1 ? setFinished(true) : goToStep(progress.activeStep + 1)} className="min-h-11">
                      {progress.activeStep === GUIDED_SETUP_STEPS.length - 1 ? <Sparkles className="mr-2 h-4 w-4" /> : null}
                      {progress.activeStep === GUIDED_SETUP_STEPS.length - 1 ? "Finish guide" : "Next"}
                      {progress.activeStep < GUIDED_SETUP_STEPS.length - 1 && <ChevronRight className="ml-1 h-4 w-4" />}
                    </Button>
                  </div>
                </footer>
              )}
            </section>
          </div>
        </DialogContent>
      </Dialog>
      <DestinationsDialog open={destinationsOpen} onOpenChange={(nextOpen) => { setDestinationsOpen(nextOpen); if (!nextOpen) void refreshDestinations(); }} />
    </>
  );
}
