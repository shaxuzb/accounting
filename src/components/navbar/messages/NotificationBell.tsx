import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import type { AnimationItem } from "lottie-web";

/** One ring lasts 1.6 s; the next begins this long after the one before. */
const REPEAT_MS = 2_000;

/** The bell itself in the 1080×1080 drawing; the lines beside it while it rings are let out over the edge. */
const VIEW_BOX = "148 196 720 720";

/** The animated bell of the navbar: it rings all the time. Until the player has loaded the plain icon stands in. */
const NotificationBell = () => {
  const container = useRef<HTMLSpanElement>(null);
  const animation = useRef<AnimationItem | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    void Promise.all([
      import("lottie-web/build/player/lottie_light"),
      import("@/assets/animations/notification-bell.json"),
    ])
      .then(([player, data]) => {
        if (cancelled || !container.current) return;
        animation.current = player.default.loadAnimation({
          container: container.current,
          renderer: "svg",
          loop: false,
          autoplay: false,
          // the player writes into the data it is given
          animationData: structuredClone(data.default),
          rendererSettings: { viewBoxSize: VIEW_BOX },
        });
        setReady(true);
      })
      // without the player the plain icon stays
      .catch(() => undefined);

    return () => {
      cancelled = true;
      animation.current?.destroy();
      animation.current = null;
    };
  }, []);

  useEffect(() => {
    // someone who has turned animations off in the system gets a still bell
    if (!ready || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ring = () => animation.current?.goToAndPlay(0, true);
    ring();
    const timer = window.setInterval(ring, REPEAT_MS);
    return () => window.clearInterval(timer);
  }, [ready]);

  return (
    <span className="relative inline-flex size-8 items-center justify-center">
      {!ready && <Bell className="text-primary-text size-7" />}
      <span ref={container} aria-hidden className={`[&>svg]:overflow-visible ${ready ? "size-full" : "absolute inset-0"}`} />
    </span>
  );
};

export default NotificationBell;
