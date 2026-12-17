import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Play } from "lucide-react";

interface VideoPreIntroProps {
  onComplete: () => void;
}

const PRE_INTRO_VIDEO_SRC =
  "/assets/aistudio/Glowing_particles_floating_in_da__aaa5ba71__1__06501f66.mp4";

export default function VideoPreIntro({ onComplete }: VideoPreIntroProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  const [needsInteraction, setNeedsInteraction] = useState(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const finish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.currentTime = 0;
    video.muted = false;
    video.volume = 1;

    const tryPlay = () => {
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise
          .then(() => {
            setNeedsInteraction(false);
          })
          .catch(() => {
            // Browser autoplay policy blocked unmuted playback until user taps
            setNeedsInteraction(true);
          });
      }
    };

    tryPlay();
  }, []);

  const handleTapToPlay = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    video.volume = 1;
    video
      .play()
      .then(() => {
        setNeedsInteraction(false);
      })
      .catch(() => {
        finish();
      });
  };

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#030305] overflow-hidden select-none"
    >
      <video
        ref={videoRef}
        src={PRE_INTRO_VIDEO_SRC}
        autoPlay
        muted={false}
        playsInline
        preload="auto"
        disablePictureInPicture
        disableRemotePlayback
        onEnded={finish}
        onError={finish}
        className="h-full w-full object-cover"
        style={{ transform: "translateZ(0)" }}
      />

      {needsInteraction && (
        <button
          type="button"
          onClick={handleTapToPlay}
          aria-label="Play intro with sound"
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-[#030305]/70 text-white transition-opacity"
        >
          <div className="flex h-20 w-20 items-center justify-center rounded-full border border-sky-400/50 bg-sky-500/15 shadow-[0_0_40px_rgba(56,189,248,0.4)] transition-transform hover:scale-105">
            <Play className="h-8 w-8 fill-sky-300 text-sky-300 translate-x-0.5" />
          </div>
          <span className="font-display text-sm font-semibold tracking-wider uppercase text-sky-200">
            Tap to Enter
          </span>
        </button>
      )}
    </motion.div>
  );
}
