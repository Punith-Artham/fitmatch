/**
 * AnimatedCards.jsx
 * Feature cards with glassmorphism, neon hover glow, and ScrollTrigger reveal.
 */
import { Link } from 'react-router-dom';

const CARDS = [
    {
        icon: (
            <svg viewBox="0 0 40 40" fill="none" className="w-10 h-10">
                <circle cx="20" cy="20" r="18" fill="rgba(59,130,246,0.15)" stroke="rgba(59,130,246,0.5)" strokeWidth="1.5" />
                <path d="M12 28 Q20 12 28 28" stroke="#60a5fa" strokeWidth="2" fill="none" strokeLinecap="round" />
                <circle cx="20" cy="14" r="3" fill="#60a5fa" />
            </svg>
        ),
        title: 'Virtual Try-On',
        desc: 'Upload your photo and see exactly how clothes fit your body before buying — no returns, no surprises.',
        accent: 'from-blue-500 to-indigo-600',
        glow: 'rgba(59,130,246,0.4)',
        link: '/men',
        cta: 'Try It Now',
    },
    {
        icon: (
            <svg viewBox="0 0 40 40" fill="none" className="w-10 h-10">
                <circle cx="20" cy="20" r="18" fill="rgba(6,182,212,0.15)" stroke="rgba(6,182,212,0.5)" strokeWidth="1.5" />
                <path d="M13 20 l5 5 l9-10" stroke="#22d3ee" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        ),
        title: 'AI Size Predictor',
        desc: 'Our model analyses your measurements and recommends the perfect size every single time across all brands.',
        accent: 'from-cyan-500 to-blue-600',
        glow: 'rgba(6,182,212,0.4)',
        link: '/men',
        cta: 'Get My Size',
    },
    {
        icon: (
            <svg viewBox="0 0 40 40" fill="none" className="w-10 h-10">
                <circle cx="20" cy="20" r="18" fill="rgba(6,182,212,0.15)" stroke="rgba(6,182,212,0.5)" strokeWidth="1.5" />
                <path d="M14 24 Q20 10 26 24" stroke="#22d3ee" strokeWidth="2" fill="none" strokeLinecap="round" />
                <circle cx="14" cy="24" r="2" fill="#22d3ee" />
                <circle cx="26" cy="24" r="2" fill="#22d3ee" />
            </svg>
        ),
        title: 'Smart Style Engine',
        desc: 'Receive personalised outfit suggestions curated by AI based on your taste, body type, and current trends.',
        accent: 'from-teal-400 to-cyan-600',
        glow: 'rgba(45,212,191,0.4)',
        link: '/women',
        cta: 'Explore Styles',
    },
];

export default function AnimatedCards() {
    return (
        <section id="features" className="bg-[#050510] py-28 px-6">
            <div className="mx-auto max-w-6xl">

                {/* Section header */}
                <div className="section-heading mb-16 text-center">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-blue-400">What We Offer</p>
                    <h2 className="text-4xl font-black text-white md:text-5xl">
                        Fashion, Redefined by{' '}
                        <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-teal-400 bg-clip-text text-transparent">
                            Intelligence
                        </span>
                    </h2>
                    <p className="mx-auto mt-4 max-w-xl text-base text-white/45">
                        Three powerful AI features working together to make you look incredible every single day.
                    </p>
                </div>

                {/* Cards grid */}
                <div className="cards-group grid gap-6 md:grid-cols-3">
                    {CARDS.map((card) => (
                        <article
                            key={card.title}
                            data-hover
                            className="reveal-card group relative overflow-hidden rounded-3xl border border-white/8 bg-white/3 p-7 backdrop-blur-xl transition-all duration-500"
                            style={{ '--glow': card.glow }}
                        >
                            {/* Hover glow backdrop */}
                            <div
                                className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                                style={{ background: `radial-gradient(circle at 50% 0%, ${card.glow} 0%, transparent 70%)` }}
                            />

                            {/* Top border glow on hover */}
                            <div
                                className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r ${card.accent} opacity-0 transition-opacity duration-500 group-hover:opacity-100`}
                            />

                            <div className="relative z-10">
                                {/* Icon */}
                                <div className="mb-5 inline-flex rounded-2xl bg-white/5 p-3 ring-1 ring-white/10 group-hover:ring-white/20 transition-all duration-300">
                                    {card.icon}
                                </div>

                                <h3 className="mb-3 text-xl font-bold text-white">{card.title}</h3>
                                <p className="mb-6 text-sm leading-relaxed text-white/50">{card.desc}</p>

                                <Link
                                    to={card.link}
                                    className={`inline-flex items-center gap-2 rounded-full bg-gradient-to-r ${card.accent} px-5 py-2 text-sm font-semibold text-white shadow-lg transition-all duration-300 hover:scale-105`}
                                >
                                    {card.cta}
                                    <svg className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                                    </svg>
                                </Link>
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}
