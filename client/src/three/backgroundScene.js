/**
 * backgroundScene.js
 * Lightweight Three.js particle scene for the hero background.
 * Runs at 60fps; disposes all resources on cleanup.
 */
import * as THREE from 'three';

/**
 * Initialise the Three.js scene and attach it to the given canvas.
 * @param {HTMLCanvasElement} canvas
 * @returns {() => void} cleanup function
 */
export function initScene(canvas) {
    let animId;
    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;
    const windowHalf = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

    /* ─── Renderer ─── */
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    renderer.setClearColor(0x000000, 0);

    /* ─── Scene & Camera ─── */
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, canvas.clientWidth / canvas.clientHeight, 0.1, 1000);
    camera.position.z = 120;

    /* ─── Particles ─── */
    const COUNT = 2800;
    const positions = new Float32Array(COUNT * 3);
    const colors = new Float32Array(COUNT * 3);

    // Accent palette: blue / cyan / indigo
    const palette = [
        new THREE.Color('#3b82f6'), // blue-500
        new THREE.Color('#06b6d4'), // cyan-500
        new THREE.Color('#6366f1'), // indigo-500
        new THREE.Color('#60a5fa'), // blue-400
        new THREE.Color('#22d3ee'), // cyan-400
    ];

    for (let i = 0; i < COUNT; i++) {
        // Toroidal distribution
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI * 2;
        const r = 60 + Math.random() * 40;
        const tubeR = 5 + Math.random() * 20;

        positions[i * 3] = (r + tubeR * Math.cos(phi)) * Math.cos(theta) * 0.9;
        positions[i * 3 + 1] = (r + tubeR * Math.cos(phi)) * Math.sin(theta) * 0.9;
        positions[i * 3 + 2] = tubeR * Math.sin(phi) + (Math.random() - 0.5) * 40;

        const col = palette[Math.floor(Math.random() * palette.length)];
        colors[i * 3] = col.r;
        colors[i * 3 + 1] = col.g;
        colors[i * 3 + 2] = col.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
        size: 0.9,
        vertexColors: true,
        transparent: true,
        opacity: 0.75,
        sizeAttenuation: true,
    });

    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    /* ─── Mouse ─── */
    const onMouseMove = (e) => {
        mouseX = e.clientX - windowHalf.x;
        mouseY = e.clientY - windowHalf.y;
    };
    document.addEventListener('mousemove', onMouseMove);

    /* ─── Resize ─── */
    const onResize = () => {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        windowHalf.x = w / 2;
        windowHalf.y = h / 2;
    };
    window.addEventListener('resize', onResize);

    /* ─── Animation loop ─── */
    const clock = new THREE.Clock();
    const animate = () => {
        animId = requestAnimationFrame(animate);
        const elapsed = clock.getElapsedTime();

        // Slow rotation
        particles.rotation.y = elapsed * 0.03;
        particles.rotation.x = elapsed * 0.012;

        // Camera follows mouse (subtle parallax)
        targetX += (mouseX * 0.015 - targetX) * 0.05;
        targetY += (-mouseY * 0.015 - targetY) * 0.05;
        camera.position.x += (targetX - camera.position.x) * 0.05;
        camera.position.y += (targetY - camera.position.y) * 0.05;
        camera.lookAt(scene.position);

        renderer.render(scene, camera);
    };

    animate();

    /* ─── Cleanup ─── */
    return () => {
        cancelAnimationFrame(animId);
        document.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('resize', onResize);
        geometry.dispose();
        material.dispose();
        renderer.dispose();
    };
}
