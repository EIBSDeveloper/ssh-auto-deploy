import { getCachedUserPreferences } from "@/utils/userPreferences";

const QR_SCAN_SOUND_PATH = "/audio/qr-scan-success.wav";

let audio: HTMLAudioElement | null = null;

function isQrScanSoundEnabled(): boolean {
  return getCachedUserPreferences().qrSound !== false;
}

function getAudio(): HTMLAudioElement {
  if (!audio) {
    audio = new Audio(QR_SCAN_SOUND_PATH);
    audio.preload = "auto";
    audio.volume = 0.55;
  }

  return audio;
}

/**
 * Unlock the confirmation audio element during the user's Start Camera click.
 * Browsers can block later playback when the scan callback runs asynchronously,
 * so we prime the same media element while user activation is still available.
 */
export function primeQrScanSuccessSound(): void {
  if (typeof window === "undefined" || typeof Audio === "undefined") return;
  if (!isQrScanSoundEnabled()) return;

  try {
    const sound = getAudio();
    sound.pause();
    sound.currentTime = 0;
    sound.muted = true;

    const playback = sound.play();
    playback
      .then(() => {
        sound.pause();
        sound.currentTime = 0;
        sound.muted = false;
      })
      .catch(() => {
        sound.muted = false;
      });
  } catch {
    // Audio support is optional; scanner startup must never fail because of it.
  }
}

/**
 * Play the short QR confirmation chime immediately after a camera decoder
 * reports a valid QR value. The preference is read synchronously from the
 * settings cache so playback is not delayed by an API request.
 */
export function playQrScanSuccessSound(): void {
  if (typeof window === "undefined" || typeof Audio === "undefined") return;
  if (!isQrScanSoundEnabled()) return;

  try {
    const sound = getAudio();
    sound.muted = false;
    sound.currentTime = 0;
    void sound.play().catch(() => {
      // Scanner flow must never fail because audio playback is unavailable.
    });
  } catch {
    // Scanner flow must never fail because audio playback is unavailable.
  }
}

