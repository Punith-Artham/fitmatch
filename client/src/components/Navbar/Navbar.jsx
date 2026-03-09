/**
 * Navbar.jsx
 * Glassmorphism sticky navbar with magnetic hover on links.
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { gsap } from 'gsap';

const NAV_LINKS = [
    { label: 'Home', to: '/' },
    { label: 'Men', to: '/men' },
    { label: 'Women', to: '/women' },
    { label: 'Features', to: '#features' },
    { label: 'Contact', to: '#contact' },
];

/** Single nav link with magnetic pull effect */
function MagneticLink({ to, children }) {
    const ref = useRef(null);

    const onMove = (e) => {
        const rect = ref.current.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = (e.clientX - cx) * 0.35;
        const dy = (e.clientY - cy) * 0.35;
        gsap.to(ref.current, { x: dx, y: dy, duration: 0.3, ease: 'power2.out' });
    };

    const onLeave = () => {
        gsap.to(ref.current, { x: 0, y: 0, duration: 0.5, ease: 'elastic.out(1, 0.4)' });
    };

    return (
        <Link
            to={to}
            ref={ref}
            data-hover
            className="relative px-1 py-1 text-sm font-medium text-white/70 transition-colors hover:text-white group"
            onMouseMove={onMove}
            onMouseLeave={onLeave}
        >
            {children}
            {/* Animated underline */}
            <span className="absolute bottom-0 left-0 h-px w-0 bg-gradient-to-r from-blue-500 to-cyan-500 transition-all duration-300 group-hover:w-full" />
        </Link>
    );
}

export default function Navbar({ cartCount = 0, token, logout }) {
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 40);
        window.addEventListener('scroll', onScroll);
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    return (
        <header
            className={`fixed top-0 left-0 right-0 z-[1000] transition-all duration-500 ${scrolled
                ? 'bg-black/70 backdrop-blur-2xl shadow-[0_1px_0_rgba(255,255,255,0.06)]'
                : 'bg-transparent'
                }`}
        >
            <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
                {/* Logo */}
                <Link
                    to="/landing"
                    data-hover
                    className="text-xl font-black tracking-tight text-white"
                >
                    <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                        Fitmatch
                    </span>
                    <span className="ml-1 text-white/90">AI</span>
                </Link>

                {/* Links */}
                <div className="hidden items-center gap-7 md:flex">
                    {NAV_LINKS.map((l) => (
                        <MagneticLink key={l.to} to={l.to}>{l.label}</MagneticLink>
                    ))}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3">
                    <Link
                        to="/cart"
                        data-hover
                        className="relative px-3 py-1.5 text-sm text-white/70 hover:text-white"
                    >
                        Cart
                        {cartCount > 0 && (
                            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-blue-500 text-[10px] font-bold text-white">
                                {cartCount}
                            </span>
                        )}
                    </Link>

                    {token ? (
                        <button
                            type="button"
                            data-hover
                            onClick={logout}
                            className="rounded-full border border-white/15 bg-white/8 px-4 py-1.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/15"
                        >
                            Logout
                        </button>
                    ) : (
                        <Link
                            to="/login"
                            data-hover
                            className="rounded-full bg-gradient-to-r from-blue-600 to-cyan-600 px-4 py-1.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition hover:scale-105 hover:shadow-blue-500/40"
                        >
                            Login
                        </Link>
                    )}
                </div>
            </nav>
        </header>
    );
}
