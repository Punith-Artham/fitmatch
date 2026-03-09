/**
 * cursorAnimation.js
 * Manages the custom cursor (dot + ring) and animated character.
 * Uses GSAP ticker for smooth lerp-based motion.
 */
import { gsap } from 'gsap';

let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;

let dotX = mouseX, dotY = mouseY;
let ringX = mouseX, ringY = mouseY;
let charX = mouseX, charY = mouseY;

let cursorState = 'idle'; // 'idle' | 'hover' | 'click'
let tickerAdded = false;
let tickerFn = null;

/**
 * Initialise the cursor system.
 * @param {HTMLElement} dotEl    - The small dot element
 * @param {HTMLElement} ringEl   - The larger ring element
 * @param {HTMLElement} charEl   - The SVG character element
 * @returns {() => void}         cleanup function
 */
export function initCursor(dotEl, ringEl, charEl) {
    // Track raw mouse position
    const onMouseMove = (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
    };

    // Handle element hover states
    const onMouseEnterHoverable = (e) => {
        const el = e.target.closest('[data-hover]');
        if (el) {
            setCursorState('hover');
            ringEl?.classList.add('ring-hover');
        }
    };

    const onMouseLeaveHoverable = () => {
        setCursorState('idle');
        ringEl?.classList.remove('ring-hover');
    };

    // Handle clicks
    const onClick = () => {
        setCursorState('click');
        gsap.to(ringEl, {
            scale: 1.6, duration: 0.15, ease: 'power2.out',
            onComplete: () => gsap.to(ringEl, { scale: 1, duration: 0.3, ease: 'elastic.out(1,0.5)' })
        });
        setTimeout(() => setCursorState('idle'), 300);
    };

    // GSAP ticker for frame-synced animation
    tickerFn = () => {
        // Dot follows instantly
        dotX += (mouseX - dotX) * 1;
        dotY += (mouseY - dotY) * 1;

        // Ring follows with gentle lag
        ringX += (mouseX - ringX) * 0.12;
        ringY += (mouseY - ringY) * 0.12;

        // Character follows with most lag (feels alive)
        charX += (mouseX - charX) * 0.07;
        charY += (mouseY - charY) * 0.07;

        if (dotEl) gsap.set(dotEl, { x: dotX, y: dotY });
        if (ringEl) gsap.set(ringEl, { x: ringX, y: ringY });
        if (charEl) gsap.set(charEl, { x: charX, y: charY });
    };

    if (!tickerAdded) {
        gsap.ticker.add(tickerFn);
        tickerAdded = true;
    }

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseover', onMouseEnterHoverable);
    document.addEventListener('mouseout', onMouseLeaveHoverable);
    document.addEventListener('click', onClick);

    // Cleanup
    return () => {
        if (tickerFn) {
            gsap.ticker.remove(tickerFn);
            tickerAdded = false;
            tickerFn = null;
        }
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseover', onMouseEnterHoverable);
        document.removeEventListener('mouseout', onMouseLeaveHoverable);
        document.removeEventListener('click', onClick);
    };
}

/** Change character emotional state */
export function setCursorState(state) {
    cursorState = state;
    // Dispatched as a custom event so CursorCharacter.jsx can react
    document.dispatchEvent(new CustomEvent('cursor-state', { detail: state }));
}

export function getCursorState() {
    return cursorState;
}
