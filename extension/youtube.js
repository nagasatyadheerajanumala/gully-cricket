chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (
    message !== "gully-clock" ||
    location.pathname !== "/watch" ||
    new URL(location.href).searchParams.get("v") !== "zryGpo3FQZY"
  )
    return;
  const player = document.querySelector("#movie_player");
  const video = player?.querySelector("video");
  if (
    !video ||
    player.classList.contains("ad-showing") ||
    !Number.isFinite(video.duration) ||
    Math.abs(video.duration - 2165) > 3 ||
    video.seeking
  )
    return reply({ waiting: true });
  reply({ time: video.currentTime, paused: video.paused });
});
