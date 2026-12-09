document.querySelectorAll("video[data-python-scene]").forEach((video) => {
  const syncPlayback = () => {
    if (document.hidden) {
      video.pause();
      return;
    }

    video.play().catch((error) => {
      if (error.name === "AbortError" && video.paused) return;
      console.error(`Could not play Python-rendered scene: ${video.currentSrc}`, error);
    });
  };

  syncPlayback();
  document.addEventListener("visibilitychange", syncPlayback);
});
