export const DARSHAN = {
  /** YouTube compliance: the player is 16:9 and never smaller than 200x200 CSS px. */
  playerAspectRatio: 16 / 9,
  playerMinSize: 200,
  /**
   * The origin the embedded player is loaded under. YouTube asks an app's web
   * view to identify itself with its bundle id as an https address; without it
   * the player refuses to load (error 153).
   */
  embedOrigin: "https://in.modeula.app",
  /** The official IFrame Player API script. */
  iframeApiUrl: "https://www.youtube.com/iframe_api",
  /** Where a video is opened when it cannot be played in the app. */
  watchUrl: (videoId: string) => `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
  /**
   * Player options. Native controls stay on, playback is inline and starts
   * only when the devotee taps play: no autoplay, no background or audio-only mode.
   */
  playerVars: { controls: 1, playsinline: 1, rel: 0, autoplay: 0 },
  /** The still picture YouTube publishes for a video, shown before the player is opened. */
  thumbnailUrl: (videoId: string) => `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`,
  /** Route parameter that opens Darshan on a given temple, e.g. from a feed post or an alert. */
  templeParam: "temple",
  /** Changes on every opening, so a repeated request for the same temple is still acted on. */
  openedAtParam: "at",
} as const;
