/**
 * ScrollSections.jsx
 * Alternating text + visual content sections with ScrollTrigger reveal,
 * parallax images, and animated stat counters.
 */
import { Link } from 'react-router-dom';

const STATS = [
    { label: 'Items in Store', value: '500+', num: 500 },
    { label: 'Happy Customers', value: '10K+', num: 10000 },
    { label: 'Brands Available', value: '50+', num: 50 },
    { label: 'Try-On Accuracy', value: '97%', num: 97 },
];

const HOW_STEPS = [
    { n: '01', title: 'Upload Your Photo', body: 'Take a selfie or upload any photo. Our AI maps your body shape and measurements instantly.' },
    { n: '02', title: 'Browse Our Collection', body: 'Explore hundreds of premium items from top brands, filtered for your style and size.' },
    { n: '03', title: 'Try-On & Compare', body: 'See exactly how each outfit looks on you with our AI-powered virtual fitting room.' },
    { n: '04', title: 'Buy with Confidence', body: 'Order knowing it fits perfectly. Free returns if not, but you probably won\'t need them.' },
];

export default function ScrollSections() {
    return (
        <>
            {/* ── Stats band ── */}
            <section className="bg-[#070712] border-y border-white/5 py-16 px-6">
                <div className="mx-auto max-w-6xl grid grid-cols-2 gap-8 md:grid-cols-4">
                    {STATS.map((s) => (
                        <div key={s.label} className="text-center">
                            <p
                                className="stat-number mb-1 text-4xl font-black text-white md:text-5xl"
                                data-target={s.num}
                            >
                                0
                            </p>
                            <p className="text-xs uppercase tracking-widest text-white/35">{s.label}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── Feature: Virtual Try-On showcase ── */}
            <section className="bg-[#050510] py-28 px-6 overflow-hidden">
                <div className="mx-auto max-w-6xl grid items-center gap-16 md:grid-cols-2">
                    {/* Text */}
                    <div className="reveal-card">
                        <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-blue-400">Feature 01</p>
                        <h2 className="section-heading mb-5 text-4xl font-black text-white md:text-5xl leading-tight">
                            See Yourself in Every Outfit,{' '}
                            <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                                Instantly
                            </span>
                        </h2>
                        <p className="mb-8 text-base leading-relaxed text-white/50">
                            Our AI rendering engine places garments onto your body with stunning realism.
                            No more guessing — see the fit, the drape, the colour, all before you spend a rupee.
                        </p>
                        <Link
                            to="/men"
                            data-hover
                            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-600 to-cyan-600 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/30 hover:scale-105 transition-transform"
                        >
                            Try It Free
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                            </svg>
                        </Link>
                    </div>

                    {/* Visual card */}
                    <div className="parallax-layer reveal-card relative">
                        <div className="relative overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-br from-blue-950 to-black p-1">
                            <div className="rounded-2xl bg-gradient-to-br from-blue-900/40 to-black p-8 min-h-[320px] flex items-center justify-center">
                                {/* Decorative avatar placeholder */}
                                <svg viewBox="0 0 160 200" fill="none" className="w-40 h-52 opacity-80">
                                    <ellipse cx="80" cy="50" rx="30" ry="30" fill="rgba(59,130,246,0.3)" stroke="#60a5fa" strokeWidth="1" />
                                    <path d="M50 90 Q60 80 80 80 Q100 80 110 90 L120 180 Q80 190 40 180 Z"
                                        fill="rgba(59,130,246,0.2)" stroke="#60a5fa" strokeWidth="1" />
                                    <text x="80" y="56" textAnchor="middle" fill="#60a5fa" fontSize="18">👤</text>
                                    {/* Outfit overlay sparkle */}
                                    <circle cx="120" cy="30" r="6" fill="#22d3ee" opacity="0.8" />
                                    <text x="120" y="34" textAnchor="middle" fill="white" fontSize="8">✨</text>
                                    <text x="80" y="140" textAnchor="middle" fill="rgba(96,165,250,0.6)" fontSize="11">AI Try-On</text>
                                </svg>
                            </div>
                            {/* Floating label */}
                            <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/10 bg-black/60 p-3 backdrop-blur">
                                <p className="text-xs font-semibold text-blue-300">✓ Perfect fit detected</p>
                                <p className="text-xs text-white/40">Size M • Confidence 97%</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── How it works ── */}
            <section id="how" className="bg-[#070712] py-28 px-6">
                <div className="mx-auto max-w-6xl">
                    <div className="section-heading mb-16 text-center">
                        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-cyan-400">How it Works</p>
                        <h2 className="text-4xl font-black text-white md:text-5xl">
                            Four Steps to Your{' '}
                            <span className="bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
                                Perfect Look
                            </span>
                        </h2>
                    </div>

                    <ol className="timeline-list grid gap-6 md:grid-cols-2">
                        {HOW_STEPS.map((step) => (
                            <li
                                key={step.n}
                                className="reveal-card group relative overflow-hidden rounded-2xl border border-white/7 bg-white/3 p-7 backdrop-blur transition hover:border-white/15"
                            >
                                <span className="mb-4 block text-5xl font-black text-white/8 group-hover:text-white/12 transition-colors">
                                    {step.n}
                                </span>
                                <h3 className="mb-2 text-lg font-bold text-white">{step.title}</h3>
                                <p className="text-sm leading-relaxed text-white/45">{step.body}</p>
                                <div className="absolute right-5 top-5 text-2xl opacity-20 group-hover:opacity-40 transition-opacity">
                                    {step.n === '01' ? '📸' : step.n === '02' ? '👗' : step.n === '03' ? '🤖' : '🛍️'}
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            {/* ── CTA banner ── */}
            <section id="contact" className="bg-[#050510] py-24 px-6">
                <div className="mx-auto max-w-4xl text-center">
                    <div className="reveal-card relative overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-br from-blue-950/80 to-cyan-950/40 p-16 backdrop-blur">
                        {/* Background orbs */}
                        <div className="absolute -top-20 -left-20 h-64 w-64 rounded-full bg-blue-600/20 blur-3xl" />
                        <div className="absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-cyan-600/20 blur-3xl" />

                        <div className="relative z-10">
                            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-cyan-400">
                                Ready to Start?
                            </p>
                            <h2 className="mb-6 text-4xl font-black text-white md:text-5xl leading-tight">
                                Look Your Best with{' '}
                                <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                                    Fitmatch AI
                                </span>
                            </h2>
                            <p className="mb-10 text-base text-white/50">
                                Join thousands of fashion lovers who shop smarter with our AI-powered platform.
                            </p>
                            <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
                                <Link
                                    to="/register"
                                    data-hover
                                    className="group relative overflow-hidden rounded-full bg-gradient-to-r from-blue-600 to-cyan-600 px-8 py-3.5 text-sm font-bold text-white shadow-2xl shadow-blue-500/30 hover:scale-105 transition-all"
                                >
                                    <span className="relative z-10">Get Started Free</span>
                                    <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent group-hover:translate-x-full transition-transform duration-700" />
                                </Link>
                                <Link
                                    to="/men"
                                    data-hover
                                    className="rounded-full border border-white/15 px-8 py-3.5 text-sm font-semibold text-white/70 hover:text-white hover:border-white/30 transition"
                                >
                                    Browse Collection
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}
