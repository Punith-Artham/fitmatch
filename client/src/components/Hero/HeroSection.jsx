/**
 * HeroSection.jsx
 * Full-viewport hero with Three.js particle canvas background,
 * GSAP text reveal on mount, and floating badge chips.
 */
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap } from 'gsap';
import { initScene } from '../../three/backgroundScene';

const BADGES = [
    { label: 'Virtual Try-On', icon: '👗', delay: 0.2 },
    { label: 'AI Styling', icon: '✨', delay: 0.4 },
    { label: 'Size Predictor', icon: '📐', delay: 0.6 },
    { label: 'Premium Brands', icon: '🏅', delay: 0.8 },
];

export default function HeroSection() {
    const canvasRef = useRef(null);
    const headingRef = useRef(null);
    const subRef = useRef(null);
    const ctaRef = useRef(null);

    /* ── Three.js scene ── */
    useEffect(() => {
        if (!canvasRef.current) return;
        const cleanup = initScene(canvasRef.current);
        return cleanup;
    }, []);

    /* ── Entry animations ── */
    useEffect(() => {
        const ctx = gsap.context(() => {
            const tl = gsap.timeline({ delay: 0.2 });

            // Split heading into chars and reveal each
            if (headingRef.current) {
                const words = headingRef.current.querySelectorAll('.word');
                tl.from(words, {
                    y: 80, opacity: 0, rotateX: 40,
                    stagger: 0.08, duration: 0.9, ease: 'power3.out',
                });
            }

            // Subtitle
            tl.from(subRef.current, {
                y: 30, opacity: 0, duration: 0.7, ease: 'power2.out',
            }, '-=0.5');

            // CTA
            tl.from(ctaRef.current, {
                y: 20, opacity: 0, duration: 0.6, ease: 'power2.out',
            }, '-=0.4');

            // Floating badges
            gsap.from('.hero-badge', {
                y: 30, opacity: 0, scale: 0.85,
                stagger: 0.15, duration: 0.8, delay: 1,
                ease: 'back.out(1.7)',
            });
        });

        return () => ctx.revert();
    }, []);

    return (
        <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050510]">

            {/* Three.js canvas */}
            <canvas
                ref={canvasRef}
                className="absolute inset-0 h-full w-full"
                style={{ opacity: 0.7 }}
            />

            {/* Radial gradient overlay */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(120,40,200,0.18),transparent)]" />
            <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-[#050510] to-transparent" />

            {/* Content */}
            <div className="relative z-10 mx-auto max-w-5xl px-6 py-28 text-center">

                {/* Eyebrow tag */}
                <div className="mx-auto mb-8 inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-blue-300 backdrop-blur">
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-400 animate-pulse" />
                    AI-Powered Fashion
                </div>

                {/* Main heading — split into .word spans for GSAP */}
                <h1
                    ref={headingRef}
                    className="mb-6 text-5xl font-black leading-tight text-white md:text-7xl lg:text-8xl"
                    style={{ perspective: '600px', transformStyle: 'preserve-3d' }}
                >
                    {['Try', 'Clothes', 'With', 'AI,'].map((w) => (
                        <span key={w} className="word mr-4 inline-block"
                            style={{ transformOrigin: 'bottom center' }}>
                            {w}
                        </span>
                    ))}
                    <br />
                    {['Look', 'Premium', 'Instantly.'].map((w) => (
                        <span key={w}
                            className="word mr-4 inline-block bg-gradient-to-r from-blue-400 via-cyan-400 to-indigo-400 bg-clip-text text-transparent"
                            style={{ transformOrigin: 'bottom center' }}>
                            {w}
                        </span>
                    ))}
                </h1>

                {/* Subtitle */}
                <p
                    ref={subRef}
                    className="mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-white/55 md:text-xl"
                >
                    Upload your photo, preview outfits instantly, get AI body measurements
                    and size recommendations from top brands — all in one beautiful experience.
                </p>

                {/* CTA buttons */}
                <div ref={ctaRef} className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
                    <Link
                        to="/men"
                        data-hover
                        className="group relative overflow-hidden rounded-full bg-gradient-to-r from-blue-600 to-cyan-600 px-8 py-3.5 text-sm font-bold text-white shadow-2xl shadow-blue-500/30 transition-all hover:scale-105 hover:shadow-blue-500/50"
                    >
                        <span className="relative z-10 flex items-center gap-2">
                            Shop Men
                            <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                            </svg>
                        </span>
                        {/* Shimmer */}
                        <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                    </Link>

                    <Link
                        to="/women"
                        data-hover
                        className="rounded-full border border-white/15 bg-white/6 px-8 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/12 hover:border-white/30"
                    >
                        Shop Women
                    </Link>
                </div>

                {/* Floating badge chips */}
                <div className="mt-14 flex flex-wrap justify-center gap-3">
                    {BADGES.map((b) => (
                        <div
                            key={b.label}
                            data-hover
                            className="hero-badge flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-white/70 backdrop-blur-sm transition hover:border-blue-500/40 hover:bg-blue-500/10 hover:text-blue-300"
                            style={{ animationDelay: `${b.delay}s` }}
                        >
                            <span>{b.icon}</span>
                            {b.label}
                        </div>
                    ))}
                </div>
            </div>

            {/* Scroll indicator */}
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-50">
                <div className="h-8 w-5 rounded-full border border-white/30 flex justify-center pt-1.5">
                    <div className="h-2 w-0.5 rounded bg-white/60 animate-bounce" />
                </div>
                <span className="text-[10px] uppercase tracking-widest text-white/40">Scroll</span>
            </div>
        </section>
    );
}
