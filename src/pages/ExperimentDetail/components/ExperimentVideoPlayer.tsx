import { useState, useRef, useEffect } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Sparkles,
  Clock,
} from "lucide-react";
import type { ExperimentVideo } from "../../../modules/experiments/experimentRegistry";
import "./ExperimentVideoPlayer.css";

interface ExperimentVideoPlayerProps {
  video?: ExperimentVideo;
  experimentName: string;
  categoryName: string;
}

function HorizontalProjectilePoster() {
  return (
    <div className="horizontal-projectile-poster">
      <svg
        viewBox="0 0 800 450"
        className="poster-svg-graphic"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Horizontal Projectile Motion Concept Poster"
      >
        <defs>
          <linearGradient id="posterGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0b0f19" />
            <stop offset="50%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <pattern id="gridPattern" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255, 255, 255, 0.04)" strokeWidth="1" />
          </pattern>
          <linearGradient id="arcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
          <marker id="arrowhead" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
          </marker>
          <marker id="arrowheadGravity" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
          </marker>
        </defs>

        <rect width="800" height="450" fill="url(#posterGrad)" />
        <rect width="800" height="450" fill="url(#gridPattern)" />

        <text x="36" y="42" fill="#64748b" fontSize="11" fontFamily="monospace" fontWeight="700" letterSpacing="1.8">
          VERTEX // KINEMATICS LAB
        </text>
        <text x="36" y="68" fill="#f8fafc" fontSize="22" fontWeight="700" fontFamily="sans-serif">
          Horizontal Projectile Motion
        </text>

        <rect x="60" y="140" width="100" height="230" fill="#1e293b" rx="4" stroke="#334155" strokeWidth="2" />
        <line x1="60" y1="140" x2="160" y2="140" stroke="#38bdf8" strokeWidth="3" />
        <text x="75" y="260" fill="#94a3b8" fontSize="12" fontFamily="monospace">Height (y₀)</text>

        <circle cx="160" cy="140" r="14" fill="#0284c7" stroke="#38bdf8" strokeWidth="2.5" />

        <line x1="160" y1="140" x2="280" y2="140" stroke="#38bdf8" strokeWidth="3.5" markerEnd="url(#arrowhead)" />
        <text x="195" y="125" fill="#38bdf8" fontSize="13" fontWeight="bold" fontFamily="sans-serif">
          v₀ (Launch Speed)
        </text>

        <path
          d="M 160 140 Q 430 140 680 370"
          fill="none"
          stroke="url(#arcGrad)"
          strokeWidth="3.5"
          strokeDasharray="6 4"
        />

        <circle cx="290" cy="155" r="7" fill="#38bdf8" />
        <line x1="290" y1="155" x2="290" y2="200" stroke="#f43f5e" strokeWidth="2" markerEnd="url(#arrowheadGravity)" />
        <text x="300" y="185" fill="#f43f5e" fontSize="12" fontWeight="bold" fontFamily="sans-serif">g</text>

        <circle cx="440" cy="210" r="7" fill="#38bdf8" />
        <line x1="440" y1="210" x2="440" y2="270" stroke="#f43f5e" strokeWidth="2" markerEnd="url(#arrowheadGravity)" />
        <text x="450" y="250" fill="#f43f5e" fontSize="12" fontWeight="bold" fontFamily="sans-serif">g</text>

        <circle cx="680" cy="370" r="8" fill="#f59e0b" stroke="#ffffff" strokeWidth="2" />

        <line x1="40" y1="370" x2="760" y2="370" stroke="#475569" strokeWidth="2" />
        <text x="690" y="395" fill="#94a3b8" fontSize="12" fontFamily="monospace">Ground (y = 0)</text>

        <line x1="160" y1="405" x2="680" y2="405" stroke="#818cf8" strokeWidth="1.5" strokeDasharray="4 4" />
        <line x1="160" y1="395" x2="160" y2="415" stroke="#818cf8" strokeWidth="1.5" />
        <line x1="680" y1="395" x2="680" y2="415" stroke="#818cf8" strokeWidth="1.5" />
        <text x="360" y="422" fill="#818cf8" fontSize="13" fontWeight="600" fontFamily="sans-serif">
          Horizontal Range (R = v₀ · t)
        </text>

        <g transform="translate(540, 50)">
          <rect width="210" height="92" fill="rgba(15, 23, 42, 0.85)" rx="8" stroke="rgba(56, 189, 248, 0.3)" strokeWidth="1" />
          <text x="14" y="24" fill="#38bdf8" fontSize="11" fontWeight="700" fontFamily="sans-serif" letterSpacing="0.5">PHYSICS PRINCIPLES</text>
          <text x="14" y="44" fill="#cbd5e1" fontSize="11" fontFamily="monospace">v_x = v₀ (Constant)</text>
          <text x="14" y="62" fill="#cbd5e1" fontSize="11" fontFamily="monospace">v_y = -g · t (Accelerated)</text>
          <text x="14" y="80" fill="#cbd5e1" fontSize="11" fontFamily="monospace">y = y₀ - ½g · t²</text>
        </g>
      </svg>
    </div>
  );
}

export default function ExperimentVideoPlayer({
  video,
  experimentName,
  categoryName,
}: ExperimentVideoPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [activeCalloutIndex, setActiveCalloutIndex] = useState<number | null>(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const title = video?.title || `${experimentName} Concept Explainer`;
  const duration = video?.duration || "2:15";
  const poster = video?.poster || "placeholder:horizontal_projectile";
  const isPlaceholderPoster =
    !video?.poster ||
    video.poster.startsWith("placeholder") ||
    video.poster.includes("unsplash");

  const callouts = video?.callouts || [
    {
      timestamp: "0:15",
      label: "Independent Velocity Vectors",
      description:
        "Horizontal velocity stays constant while vertical velocity accelerates downward under gravity.",
    },
    {
      timestamp: "0:45",
      label: "Parabolic Flight Path",
      description:
        "Combining constant horizontal speed (v_x) and accelerated vertical fall (v_y) forms a parabolic arc.",
    },
    {
      timestamp: "1:30",
      label: "Impact & Range Calculation",
      description:
        "Horizontal range is determined by initial launch speed and time of flight under gravity.",
    },
  ];

  const handleTogglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          setIsPlaying(true);
        });
    }
  };

  const handleToggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const cur = videoRef.current.currentTime;
    const dur = videoRef.current.duration || 1;
    setProgress((cur / dur) * 100);
  };

  const handleProgressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setProgress(val);
    if (videoRef.current && videoRef.current.duration) {
      videoRef.current.currentTime = (val / 100) * videoRef.current.duration;
    }
  };

  const handleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      containerRef.current.requestFullscreen().catch(() => {});
    }
  };

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const onEnded = () => setIsPlaying(false);
    el.addEventListener("ended", onEnded);
    return () => el.removeEventListener("ended", onEnded);
  }, []);

  return (
    <div className="experiment-video-section">
      <div className="video-player-container" ref={containerRef}>
        {/* Poster & Video Media Layer */}
        <div className="video-media-wrapper">
          <video
            ref={videoRef}
            src={video?.source || "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"}
            poster={!isPlaceholderPoster ? poster : undefined}
            playsInline
            muted={isMuted}
            onTimeUpdate={handleTimeUpdate}
            className={`video-element ${isPlaying ? "playing" : ""}`}
          />

          {!isPlaying && isPlaceholderPoster && <HorizontalProjectilePoster />}

          {!isPlaying && (
            <div className="video-poster-overlay" onClick={handleTogglePlay}>
              <div className="poster-gradient" />
              <button
                type="button"
                className="big-play-btn"
                aria-label="Play educational video"
              >
                <Play size={36} className="play-icon" />
              </button>
              <div className="poster-meta">
                <span className="poster-tag">{categoryName}</span>
                <h3 className="poster-title">{title}</h3>
                <span className="poster-duration">
                  <Clock size={14} /> {duration}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Video Control Bar */}
        <div className="video-control-bar">
          <button
            type="button"
            className="control-btn"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? "Pause video" : "Play video"}
          >
            {isPlaying ? <Pause size={18} /> : <Play size={18} />}
          </button>

          <div className="scrubber-wrapper">
            <input
              type="range"
              min={0}
              max={100}
              value={progress}
              onChange={handleProgressChange}
              className="video-scrubber"
              aria-label="Video seek bar"
            />
          </div>

          <div className="control-meta">
            <button
              type="button"
              className="control-btn"
              onClick={handleToggleMute}
              aria-label={isMuted ? "Unmute audio" : "Mute audio"}
            >
              {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>

            <button
              type="button"
              className="control-btn"
              onClick={handleFullscreen}
              aria-label="Fullscreen view"
            >
              <Maximize size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Educational Concept Callouts Panel */}
      <div className="video-callouts-card">
        <div className="callouts-card-header">
          <Sparkles size={16} className="sparkle-icon" />
          <h4>Key Concept Breakdown</h4>
        </div>
        <div className="callouts-list">
          {callouts.map((callout, idx) => (
            <div
              key={idx}
              className={`callout-item ${
                activeCalloutIndex === idx ? "active" : ""
              }`}
              onClick={() => setActiveCalloutIndex(idx)}
            >
              <div className="callout-header">
                <span className="callout-timestamp">{callout.timestamp}</span>
                <span className="callout-label">{callout.label}</span>
              </div>
              <p className="callout-desc">{callout.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
