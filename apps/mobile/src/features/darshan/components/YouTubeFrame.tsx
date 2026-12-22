import React, { useMemo } from "react";
import { WebView } from "react-native-webview";
import { tokens } from "@modeula/ui-tokens";
import { DARSHAN } from "@/config";

/**
 * The official YouTube IFrame Player in a web view. The player's own poster
 * and play button are the tap-to-play surface and its native controls are
 * left as they are. Nothing is overlaid on it and nothing plays until tapped.
 * `onError` receives YouTube's error code (100, 101, 150 and 153 mean the
 * video cannot be shown embedded).
 */
export const YouTubeFrame = React.memo(function YouTubeFrame({ videoId, onError }: { videoId: string; onError: (code: number) => void }) {
  const html = useMemo(() => {
    const options = JSON.stringify({ videoId, width: "100%", height: "100%", playerVars: { ...DARSHAN.playerVars, origin: DARSHAN.embedOrigin } });
    return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">
<style>html,body,#player{margin:0;padding:0;width:100%;height:100%;background:${tokens.colors.surface_dark};overflow:hidden}</style></head>
<body><div id="player"></div><script src="${DARSHAN.iframeApiUrl}"></script><script>
function onYouTubeIframeAPIReady(){var o=${options};o.events={onError:function(e){window.ReactNativeWebView.postMessage(String(e.data))}};new YT.Player("player",o)}
</script></body></html>`;
  }, [videoId]);

  return (
    <WebView
      source={{ html, baseUrl: DARSHAN.embedOrigin }}
      originWhitelist={["*"]}
      javaScriptEnabled
      allowsInlineMediaPlayback
      allowsFullscreenVideo
      mediaPlaybackRequiresUserAction
      scrollEnabled={false}
      bounces={false}
      onMessage={(event) => { const code = Number(event.nativeEvent.data); if (Number.isFinite(code)) onError(code); }}
      style={{ flex: 1, backgroundColor: tokens.colors.surface_dark, borderRadius: tokens.radius.card }}
    />
  );
});
