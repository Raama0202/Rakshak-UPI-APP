import type { DeviceSecurityState } from "./mockBankApi";

export function scanDeviceSecurity(): DeviceSecurityState {
  const userAgent = navigator.userAgent.toLowerCase();
  const platform = navigator.platform.toLowerCase();

  const emulatorLikely =
    /emulator|simulator|x86|genymotion/.test(userAgent) ||
    (platform.includes("win") && /android/.test(userAgent));

  const developerModeLikely =
    (window as Window & { __REACT_DEVTOOLS_GLOBAL_HOOK__?: unknown }).__REACT_DEVTOOLS_GLOBAL_HOOK__ !==
    undefined;

  const usbDebuggingLikely = /chrome\/\d+/.test(userAgent) && /android/.test(userAgent);
  const vpnLikely = false;
  const screenCaptureAgentLikely = /(scrcpy|teamviewer|anydesk|vysor|mobizen|screenrecorder|screen recorder|cast|mirroring|streamlabs|obs)/.test(userAgent);
  const embeddedContextLikely = window.self !== window.top;
  const screenRecordingLikely = screenCaptureAgentLikely || embeddedContextLikely;

  return {
    developerModeLikely,
    usbDebuggingLikely,
    vpnLikely,
    emulatorLikely,
    screenRecordingLikely,
  };
}

export function hasCriticalDeviceRisk(state: DeviceSecurityState): boolean {
  return (
    state.developerModeLikely ||
    state.usbDebuggingLikely ||
    state.emulatorLikely ||
    state.screenRecordingLikely
  );
}
