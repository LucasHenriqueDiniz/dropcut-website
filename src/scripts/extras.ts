// The recording of the app plays only while it is on the screen.
const video = document.querySelector<HTMLVideoElement>('[data-extras]')!;

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) void video.play().catch(() => {});
    else video.pause();
  }, { threshold: 0.35 }).observe(video);
}
