/**
 * scrollEffects.js
 * Registers all GSAP ScrollTrigger-based animations for the landing page.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Initialise all scroll animations.
 * Call this once after the landing page has mounted.
 * @returns {() => void} cleanup that kills all ScrollTriggers
 */
export function initScrollEffects() {
    const triggers = [];

    /* ─── Staggered card reveals ─── */
    document.querySelectorAll('.reveal-card').forEach((el) => {
        const t = gsap.from(el, {
            scrollTrigger: {
                trigger: el,
                start: 'top 88%',
                toggleActions: 'play none none reverse',
            },
            y: 60,
            opacity: 0,
            duration: 0.9,
            ease: 'power3.out',
        });
        triggers.push(t);
    });

    /* ─── Staggered feature cards group ─── */
    const cardGroup = document.querySelector('.cards-group');
    if (cardGroup) {
        const t = gsap.from(cardGroup.children, {
            scrollTrigger: {
                trigger: cardGroup,
                start: 'top 85%',
                toggleActions: 'play none none reverse',
            },
            y: 70,
            opacity: 0,
            stagger: 0.15,
            duration: 0.85,
            ease: 'power3.out',
        });
        triggers.push(t);
    }

    /* ─── Parallax image layers ─── */
    document.querySelectorAll('.parallax-layer').forEach((el) => {
        const t = gsap.to(el, {
            scrollTrigger: {
                trigger: el,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1.5,
            },
            y: -80,
            ease: 'none',
        });
        triggers.push(t);
    });

    /* ─── Section heading reveals ─── */
    document.querySelectorAll('.section-heading').forEach((el) => {
        const t = gsap.from(el, {
            scrollTrigger: {
                trigger: el,
                start: 'top 90%',
                toggleActions: 'play none none reverse',
            },
            y: 40,
            opacity: 0,
            duration: 0.8,
            ease: 'power2.out',
        });
        triggers.push(t);
    });

    /* ─── Stat counter animation ─── */
    document.querySelectorAll('.stat-number').forEach((el) => {
        const target = parseFloat(el.dataset.target || '0');
        const obj = { val: 0 };
        const t = gsap.to(obj, {
            scrollTrigger: {
                trigger: el,
                start: 'top 85%',
                toggleActions: 'play none none none',
            },
            val: target,
            duration: 2,
            ease: 'power1.out',
            onUpdate: () => {
                el.textContent = target % 1 === 0
                    ? Math.round(obj.val).toLocaleString()
                    : obj.val.toFixed(1);
            },
        });
        triggers.push(t);
    });

    /* ─── Timeline steps stagger ─── */
    const timeline = document.querySelector('.timeline-list');
    if (timeline) {
        const t = gsap.from(timeline.children, {
            scrollTrigger: {
                trigger: timeline,
                start: 'top 80%',
                toggleActions: 'play none none reverse',
            },
            x: -50,
            opacity: 0,
            stagger: 0.2,
            duration: 0.75,
            ease: 'power2.out',
        });
        triggers.push(t);
    }

    // Cleanup function
    return () => {
        triggers.forEach((t) => t?.scrollTrigger?.kill());
        ScrollTrigger.getAll().forEach((st) => st.kill());
    };
}
