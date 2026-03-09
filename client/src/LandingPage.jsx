/**
 * LandingPage.jsx
 * Assembles all landing page components and initialises scroll animations.
 */
import { useEffect } from 'react';
import Navbar from './components/Navbar/Navbar';
import HeroSection from './components/Hero/HeroSection';
import AnimatedCards from './components/Cards/AnimatedCards';
import ScrollSections from './components/Sections/ScrollSections';
import Footer from './components/Footer/Footer';

import { initScrollEffects } from './animations/scrollEffects';

export default function LandingPage({ cartCount = 0, token, logout }) {
    useEffect(() => {
        // Small delay so DOM is fully painted before running ScrollTrigger
        const id = setTimeout(() => {
            const cleanup = initScrollEffects();
            return cleanup;
        }, 200);
        return () => clearTimeout(id);
    }, []);

    return (
        <>

            {/* Navbar */}
            <Navbar cartCount={cartCount} token={token} logout={logout} />

            {/* Page sections */}
            <main>
                <HeroSection />
                <AnimatedCards />
                <ScrollSections />
            </main>

            <Footer />
        </>
    );
}
