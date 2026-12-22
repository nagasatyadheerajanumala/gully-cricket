// Narrow playback bridge for one ACC replay. Never returns content or account data.
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (
    sender.id !== chrome.runtime.id ||
    location.pathname !== "/watch" ||
    new URL(location.href).searchParams.get("v") !== "zryGpo3FQZY"
  )
    return;
  const seek = message?.type === "gully-revisit";
  if (!seek && message !== "gully-clock") return;
  const player = document.querySelector("#movie_player"),
    video = player?.querySelector("video");
  if (
    !video ||
    player.classList.contains("ad-showing") ||
    !Number.isFinite(video.duration) ||
    Math.abs(video.duration - 2165) > 3 ||
    video.seeking
  ) {
    reply({ waiting: true });
    return;
  }
  if (seek) {
    if (
      !Number.isInteger(message.at) ||
      message.at < 0 ||
      message.at > video.currentTime
    )
      return;
    video.currentTime = message.at;
    reply({ moved: true });
    return;
  }
  reply({ time: video.currentTime, paused: video.paused });
});
