/**
 * Footer.jsx
 * Minimal futuristic footer with gradient brand name and social links.
 */
import { Link } from 'react-router-dom';

const LINKS = {
    Shop: [{ l: 'Men', to: '/men' }, { l: 'Women', to: '/women' }, { l: 'New Arrivals', to: '/men' }],
    Account: [{ l: 'Login', to: '/login' }, { l: 'Register', to: '/register' }, { l: 'Profile', to: '/profile' }],
    Info: [{ l: 'Home', to: '/' }, { l: 'Cart', to: '/cart' }, { l: 'Orders', to: '/orders' }],
};

export default function Footer() {
    return (
        <footer className="border-t border-white/6 bg-[#030308] px-6 pt-16 pb-8">
            <div className="mx-auto max-w-6xl">
                <div className="grid gap-12 md:grid-cols-4">

                    {/* Brand */}
                    <div className="md:col-span-1">
                        <p className="mb-3 text-2xl font-black">
                            <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                                Fitmatch
                            </span>
                            <span className="text-white"> AI</span>
                        </p>
                        <p className="text-sm leading-relaxed text-white/35">
                            The future of fashion shopping. Try, fit, and style with the power of artificial intelligence.
                        </p>
                        {/* Social icons */}
                        <div className="mt-6 flex gap-3">
                            {['𝕏', '📸', '🔗'].map((icon) => (
                                <button
                                    key={icon}
                                    type="button"
                                    data-hover
                                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-sm text-white/50 hover:border-blue-500/50 hover:text-blue-400 transition"
                                >
                                    {icon}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Links */}
                    {Object.entries(LINKS).map(([group, items]) => (
                        <div key={group}>
                            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-white/30">{group}</p>
                            <ul className="space-y-2.5">
                                {items.map(({ l, to }) => (
                                    <li key={l}>
                                        <Link
                                            to={to}
                                            data-hover
                                            className="text-sm text-white/45 transition hover:text-blue-300"
                                        >
                                            {l}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                {/* Bottom bar */}
                <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/6 pt-6 sm:flex-row">
                    <p className="text-xs text-white/25">
                        © 2026 Fitmatch AI. All rights reserved.
                    </p>
                    <p className="text-xs text-white/20">
                        Powered by MERN + Flask AI + Three.js
                    </p>
                </div>
            </div>
        </footer>
    );
}
