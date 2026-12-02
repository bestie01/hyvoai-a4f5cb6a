export interface SetupConnection {
  isConnected: boolean;
  needsReconnect: boolean;
}

export interface SetupDestination {
  is_enabled: boolean;
  stream_key: string | null;
}

export type AccountStatus = "connected" | "not_connected" | "error" | "expired";

export function isConnectionReady(connection: SetupConnection | null | undefined) {
  return Boolean(connection?.isConnected && !connection.needsReconnect);
}

export function getAccountStatus(
  connection: SetupConnection | null | undefined,
  error?: string | null,
): AccountStatus {
  if (error) return "error";
  if (connection?.needsReconnect) return "expired";
  return isConnectionReady(connection) ? "connected" : "not_connected";
}

/** A saved key is a real configuration, even when its destination is switched off. */
export function hasConfiguredDestination(destinations: SetupDestination[]) {
  return destinations.some((destination) => Boolean(destination.stream_key?.trim()));
}

/** Only enabled keys and unexpired OAuth connections count as broadcast targets. */
export function hasReadyBroadcastTarget(
  destinations: SetupDestination[],
  twitch: SetupConnection | null | undefined,
  youtube: SetupConnection | null | undefined,
) {
  return isConnectionReady(twitch)
    || isConnectionReady(youtube)
    || destinations.some((destination) => destination.is_enabled && Boolean(destination.stream_key?.trim()));
}

export interface BroadcastReadinessInput {
  hasTarget: boolean;
  cameraGranted: boolean;
  microphoneGranted: boolean;
  savedSceneCount: number;
  streamTitle: string;
}

/** Configuration readiness only; this never asserts that a broadcast is live. */
export function isBroadcastSetupReady(input: BroadcastReadinessInput) {
  return input.hasTarget
    && input.cameraGranted
    && input.microphoneGranted
    && input.savedSceneCount > 0
    && input.streamTitle.trim().length > 0;
}
