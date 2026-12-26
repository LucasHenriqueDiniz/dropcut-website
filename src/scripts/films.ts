// A recording of the app plays only while it is on the screen.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const watcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const film = target as HTMLVideoElement;
      if (isIntersecting) void film.play().catch(() => {});
      else film.pause();
    }
  }, { threshold: 0.35 });
  for (const film of document.querySelectorAll('[data-recording]')) watcher.observe(film);
}
