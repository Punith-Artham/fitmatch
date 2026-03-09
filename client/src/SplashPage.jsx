import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

/* ─── Animated letter component ─────────────────────────────── */
function AnimatedLetter({ char, delay }) {
  return (
    <span
      className="splash-letter"
      style={{ animationDelay: `${delay}ms` }}
    >
      {char}
    </span>
  );
}

const BRAND = 'Fitmatch';
const BRAND2 = 'AI';

export default function SplashPage() {
  const navigate = useNavigate();
  const [exiting, setExiting] = useState(false);

  /* Auto-redirect after 7 s of inactivity */
  useEffect(() => {
    const timer = setTimeout(() => handleEnter(), 7000);
    return () => clearTimeout(timer);
  }, []);

  const handleEnter = () => {
    if (exiting) return;
    setExiting(true);
    setTimeout(() => navigate('/landing'), 800);
  };

  return (
    <>
      <style>{`
        /* ── base ── */
        .splash-root {
          position: fixed;
          inset: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: #000;
          overflow: hidden;
          z-index: 9999;
          cursor: pointer;
          transition: opacity 0.8s cubic-bezier(0.4,0,0.2,1),
                      transform 0.8s cubic-bezier(0.4,0,0.2,1);
        }
        .splash-root.exit {
          opacity: 0;
          transform: scale(1.06);
          pointer-events: none;
        }

        /* ── animated gradient orbs ── */
        .orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(90px);
          opacity: 0;
          animation: orbPop 1.2s forwards;
        }
        .orb-1 {
          width: 520px; height: 520px;
          background: radial-gradient(circle, #8b5cf6 0%, transparent 70%);
          top: -100px; left: -140px;
          animation-delay: 0.2s;
        }
        .orb-2 {
          width: 400px; height: 400px;
          background: radial-gradient(circle, #ec4899 0%, transparent 70%);
          bottom: -80px; right: -80px;
          animation-delay: 0.5s;
        }
        .orb-3 {
          width: 280px; height: 280px;
          background: radial-gradient(circle, #06b6d4 0%, transparent 70%);
          top: 50%; left: 55%;
          animation-delay: 0.8s;
        }
        @keyframes orbPop {
          to { opacity: 0.35; }
        }

        /* ── moving grid ── */
        .splash-grid {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px);
          background-size: 60px 60px;
          animation: gridDrift 18s linear infinite;
          opacity: 0.5;
        }
        @keyframes gridDrift {
          0%   { background-position: 0 0; }
          100% { background-position: 60px 60px; }
        }

        /* ── floating particles ── */
        .particles {
          position: absolute;
          inset: 0;
          pointer-events: none;
        }
        .particle {
          position: absolute;
          border-radius: 50%;
          background: white;
          opacity: 0;
          animation: floatUp var(--dur, 6s) ease-in infinite;
          animation-delay: var(--delay, 0s);
        }
        @keyframes floatUp {
          0%   { opacity: 0;   transform: translateY(0) scale(1); }
          20%  { opacity: 0.5; }
          80%  { opacity: 0.2; }
          100% { opacity: 0;   transform: translateY(-110vh) scale(0.4); }
        }

        /* ── horizontal shimmer line ── */
        .shimmer-line {
          position: absolute;
          left: 0; right: 0;
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.5), transparent);
          animation: shimmerSweep 3s ease-in-out infinite;
          top: 48%;
        }
        @keyframes shimmerSweep {
          0%, 100% { opacity: 0; transform: scaleX(0.2); }
          50%       { opacity: 1; transform: scaleX(1); }
        }

        /* ── brand letters ── */
        .splash-brand {
          display: flex;
          align-items: baseline;
          gap: 0;
          position: relative;
          z-index: 2;
        }
        .splash-word {
          display: flex;
        }
        .splash-letter {
          display: inline-block;
          font-size: clamp(3.5rem, 10vw, 8rem);
          font-weight: 900;
          letter-spacing: -0.03em;
          line-height: 1;
          color: transparent;
          background: linear-gradient(135deg, #fff 0%, #d8b4fe 50%, #f9a8d4 100%);
          -webkit-background-clip: text;
          background-clip: text;
          opacity: 0;
          transform: translateY(40px) rotateX(40deg);
          animation: letterReveal 0.6s cubic-bezier(0.16,1,0.3,1) forwards;
        }
        @keyframes letterReveal {
          to { opacity: 1; transform: translateY(0) rotateX(0deg); }
        }
        .splash-ai {
          font-size: clamp(1.8rem, 5vw, 4rem);
          font-weight: 900;
          letter-spacing: 0.08em;
          background: linear-gradient(135deg, #a78bfa, #ec4899);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          opacity: 0;
          margin-left: 0.35em;
          align-self: flex-start;
          margin-top: 0.35em;
          animation: fadeSlideIn 0.8s cubic-bezier(0.16,1,0.3,1) forwards;
          animation-delay: 1050ms;
        }
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateX(-12px); }
          to   { opacity: 1; transform: translateX(0); }
        }

        /* ── tagline ── */
        .splash-tagline {
          position: relative;
          z-index: 2;
          margin-top: 1.4rem;
          font-size: clamp(0.85rem, 2.2vw, 1.15rem);
          letter-spacing: 0.3em;
          text-transform: uppercase;
          color: rgba(255,255,255,0.55);
          opacity: 0;
          animation: fadeSlideIn 0.9s ease forwards;
          animation-delay: 1400ms;
        }
        .tagline-word {
          display: inline-block;
        }
        .tagline-dot {
          color: #a78bfa;
          margin: 0 0.6em;
        }

        /* ── divider bar ── */
        .splash-divider {
          position: relative;
          z-index: 2;
          width: 0;
          height: 1px;
          background: linear-gradient(90deg, transparent, #a78bfa, #ec4899, transparent);
          margin: 1.6rem auto 0;
          animation: expandW 0.8s cubic-bezier(0.16,1,0.3,1) forwards;
          animation-delay: 1700ms;
        }
        @keyframes expandW {
          to { width: 320px; }
        }

        /* ── CTA button ── */
        .splash-cta {
          position: relative;
          z-index: 2;
          margin-top: 2.4rem;
          padding: 0.9rem 3rem;
          font-size: 0.95rem;
          font-weight: 700;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: #fff;
          border: 1.5px solid rgba(255,255,255,0.25);
          border-radius: 100px;
          background: rgba(255,255,255,0.07);
          backdrop-filter: blur(12px);
          cursor: pointer;
          opacity: 0;
          animation: fadeSlideIn 0.9s ease forwards;
          animation-delay: 2100ms;
          overflow: hidden;
          transition: border-color 0.3s, background 0.3s, transform 0.25s, box-shadow 0.3s;
        }
        .splash-cta::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, #8b5cf6, #ec4899, #06b6d4);
          opacity: 0;
          transition: opacity 0.3s;
          border-radius: 100px;
        }
        .splash-cta:hover::before  { opacity: 0.25; }
        .splash-cta:hover {
          border-color: rgba(167,139,250,0.7);
          transform: translateY(-3px) scale(1.03);
          box-shadow: 0 0 40px rgba(139,92,246,0.45), 0 8px 32px rgba(0,0,0,0.4);
        }
        .splash-cta:active {
          transform: scale(0.97);
        }
        .splash-cta span {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          gap: 0.6em;
        }
        .cta-arrow {
          display: inline-block;
          transition: transform 0.3s;
        }
        .splash-cta:hover .cta-arrow {
          transform: translateX(5px);
        }

        /* ── bottom hint ── */
        .splash-hint {
          position: absolute;
          bottom: 2.4rem;
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.5rem;
          opacity: 0;
          animation: fadeSlideIn 0.8s ease forwards;
          animation-delay: 2600ms;
          z-index: 2;
        }
        .hint-mouse {
          width: 22px; height: 34px;
          border: 1.5px solid rgba(255,255,255,0.3);
          border-radius: 20px;
          display: flex;
          justify-content: center;
          padding-top: 5px;
        }
        .hint-scroll {
          width: 3px; height: 7px;
          background: rgba(255,255,255,0.6);
          border-radius: 2px;
          animation: scrollBounce 1.8s ease-in-out infinite;
        }
        @keyframes scrollBounce {
          0%, 100% { transform: translateY(0); opacity: 1; }
          50%       { transform: translateY(5px); opacity: 0.3; }
        }
        .hint-text {
          font-size: 0.65rem;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: rgba(255,255,255,0.3);
        }

        /* ── glow pulse ring behind brand ── */
        .splash-ring {
          position: absolute;
          width: 340px; height: 340px;
          border-radius: 50%;
          border: 1px solid rgba(167,139,250,0.15);
          animation: ringPulse 3s ease-in-out infinite;
          pointer-events: none;
          z-index: 1;
        }
        .splash-ring-2 {
          width: 500px; height: 500px;
          border-color: rgba(236,72,153,0.08);
          animation-delay: 1.5s;
        }
        @keyframes ringPulse {
          0%, 100% { transform: scale(1); opacity: 0.4; }
          50%       { transform: scale(1.08); opacity: 0.9; }
        }
      `}</style>

      <div
        className={`splash-root${exiting ? ' exit' : ''}`}
        onClick={handleEnter}
        role="button"
        tabIndex={0}
        aria-label="Enter Fitmatch AI"
        onKeyDown={(e) => e.key === 'Enter' && handleEnter()}
      >
        {/* Ambient orbs */}
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />

        {/* Moving grid */}
        <div className="splash-grid" />

        {/* Shimmer line */}
        <div className="shimmer-line" />

        {/* Subtle glow rings */}
        <div className="splash-ring" />
        <div className="splash-ring splash-ring-2" />

        {/* Floating particles */}
        <div className="particles">
          {Array.from({ length: 22 }).map((_, i) => (
            <div
              key={i}
              className="particle"
              style={{
                left: `${Math.random() * 100}%`,
                bottom: `${Math.random() * 20}%`,
                width: `${2 + Math.random() * 3}px`,
                height: `${2 + Math.random() * 3}px`,
                '--dur': `${5 + Math.random() * 8}s`,
                '--delay': `${Math.random() * 6}s`,
              }}
            />
          ))}
        </div>

        {/* Brand name */}
        <div className="splash-brand">
          <div className="splash-word">
            {BRAND.split('').map((char, i) => (
              <AnimatedLetter key={i} char={char} delay={200 + i * 85} />
            ))}
          </div>
          <span className="splash-ai">{BRAND2}</span>
        </div>

        {/* Tagline */}
        <p className="splash-tagline">
          <span className="tagline-word">Virtual Try-On</span>
          <span className="tagline-dot">·</span>
          <span className="tagline-word">AI Styling</span>
          <span className="tagline-dot">·</span>
          <span className="tagline-word">Premium Fashion</span>
        </p>

        {/* Divider */}
        <div className="splash-divider" />

        {/* CTA */}
        <button
          type="button"
          className="splash-cta"
          onClick={(e) => { e.stopPropagation(); handleEnter(); }}
        >
          <span>
            Enter the Store
            <span className="cta-arrow">→</span>
          </span>
        </button>

        {/* Bottom scroll hint */}
        <div className="splash-hint">
          <div className="hint-mouse">
            <div className="hint-scroll" />
          </div>
          <span className="hint-text">click anywhere</span>
        </div>
      </div>
    </>
  );
}
