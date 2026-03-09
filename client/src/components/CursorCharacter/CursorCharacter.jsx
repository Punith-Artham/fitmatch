/**
 * CursorCharacter.jsx
 * Renders the custom cursor (dot + ring) and an SVG character that follows
 * with progressive lag. Listens to 'cursor-state' events to change expressions.
 */
import { useEffect, useRef, useState } from 'react';
import { initCursor } from '../../animations/cursorAnimation';

export default function CursorCharacter() {
    const dotRef = useRef(null);
    const ringRef = useRef(null);
    const charRef = useRef(null);
    const [state, setState] = useState('idle'); // idle | hover | click

    useEffect(() => {
        const cleanup = initCursor(dotRef.current, ringRef.current, charRef.current);

        const onState = (e) => setState(e.detail);
        document.addEventListener('cursor-state', onState);

        return () => {
            cleanup?.();
            document.removeEventListener('cursor-state', onState);
        };
    }, []);

    /* ── Eye expressions per state ── */
    const eyeLeft = state === 'click' ? '⌓' : state === 'hover' ? '◕' : '●';
    const eyeRight = eyeLeft;
    const mouth = state === 'click' ? 'M 11 21 Q 16 26 21 21'
        : state === 'hover' ? 'M 10 19 Q 16 25 22 19'
            : 'M 11 20 Q 16 24 21 20';

    return (
        <>
            {/* ── Styles ── */}
            <style>{`
        .cursor-dot {
          position: fixed;
          top: -4px; left: -4px;
          width: 8px; height: 8px;
          background: #fff;
          border-radius: 50%;
          pointer-events: none;
          z-index: 99999;
          mix-blend-mode: difference;
          will-change: transform;
        }
        .cursor-ring {
          position: fixed;
          top: -20px; left: -20px;
          width: 40px; height: 40px;
          border: 1.5px solid rgba(167,139,250,0.7);
          border-radius: 50%;
          pointer-events: none;
          z-index: 99998;
          will-change: transform;
          transition: width 0.25s, height 0.25s, border-color 0.25s, top 0.01s, left 0.01s;
        }
        .cursor-ring.ring-hover {
          width: 60px; height: 60px;
          top: -30px; left: -30px;
          border-color: rgba(236,72,153,0.8);
          background: rgba(139,92,246,0.08);
        }
        .cursor-char {
          position: fixed;
          top: -36px; left: -18px;
          width: 36px;
          pointer-events: none;
          z-index: 99997;
          will-change: transform;
        }

        /* Idle head bob */
        @keyframes charBob {
          0%, 100% { transform: translateY(0px); }
          50%       { transform: translateY(-4px); }
        }
        .cursor-char { animation: charBob 2.4s ease-in-out infinite; }

        /* Eye blink */
        @keyframes eyeBlink {
          0%, 90%, 100% { transform: scaleY(1); }
          95%           { transform: scaleY(0.05); }
        }
        .char-eye { animation: eyeBlink 4s ease-in-out infinite; display: inline-block; }

        /* Excited jiggle on hover */
        @keyframes charJiggle {
          0%, 100% { rotate: 0deg; }
          25%       { rotate: -8deg; }
          75%       { rotate: 8deg; }
        }
      `}</style>

            {/* Dot */}
            <div ref={dotRef} className="cursor-dot" />

            {/* Ring */}
            <div ref={ringRef} className="cursor-ring" />

            {/* SVG Character */}
            <div
                ref={charRef}
                className="cursor-char"
                style={state === 'hover' ? { animation: 'charJiggle 0.35s ease-in-out infinite' } : undefined}
            >
                <svg
                    viewBox="0 0 32 44"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                >
                    {/* Glow backdrop */}
                    <ellipse cx="16" cy="42" rx="9" ry="2.5"
                        fill="rgba(139,92,246,0.3)" />

                    {/* Body */}
                    <rect x="10" y="27" width="12" height="13" rx="4"
                        fill="#1e1b4b" stroke="rgba(167,139,250,0.6)" strokeWidth="0.8" />

                    {/* Arms */}
                    <line x1="10" y1="30" x2="6" y2="35" stroke="rgba(167,139,250,0.8)" strokeWidth="2" strokeLinecap="round" />
                    <line x1="22" y1="30" x2="26" y2="35" stroke="rgba(167,139,250,0.8)" strokeWidth="2" strokeLinecap="round" />

                    {/* Head */}
                    <circle cx="16" cy="19" r="12"
                        fill="#312e81" stroke="rgba(167,139,250,0.7)" strokeWidth="0.8" />

                    {/* Inner face glow */}
                    <circle cx="16" cy="19" r="10" fill="rgba(139,92,246,0.08)" />

                    {/* Eyes */}
                    <g className="char-eye" style={{ transformOrigin: '12px 17px' }}>
                        <circle cx="12" cy="17" r={state === 'click' ? 1.2 : 2}
                            fill={state === 'hover' ? '#ec4899' : '#a78bfa'} />
                    </g>
                    <g className="char-eye" style={{ transformOrigin: '20px 17px' }}>
                        <circle cx="20" cy="17" r={state === 'click' ? 1.2 : 2}
                            fill={state === 'hover' ? '#ec4899' : '#a78bfa'} />
                    </g>

                    {/* Pupils */}
                    {state !== 'click' && (
                        <>
                            <circle cx="12.8" cy="17.5" r="0.8" fill="#fff" opacity="0.8" />
                            <circle cx="20.8" cy="17.5" r="0.8" fill="#fff" opacity="0.8" />
                        </>
                    )}

                    {/* Mouth */}
                    <path d={mouth}
                        stroke={state === 'hover' ? '#ec4899' : '#a78bfa'}
                        strokeWidth="1.2" strokeLinecap="round" fill="none" />

                    {/* Antenna */}
                    <line x1="16" y1="7" x2="16" y2="2" stroke="rgba(167,139,250,0.8)" strokeWidth="1.2" strokeLinecap="round" />
                    <circle cx="16" cy="2" r="1.8" fill="#ec4899" />

                    {/* Cheek blush on hover */}
                    {state === 'hover' && (
                        <>
                            <ellipse cx="9" cy="20.5" rx="2.5" ry="1.2" fill="rgba(236,72,153,0.25)" />
                            <ellipse cx="23" cy="20.5" rx="2.5" ry="1.2" fill="rgba(236,72,153,0.25)" />
                        </>
                    )}
                </svg>
            </div>
        </>
    );
}
