import { useEffect, useRef } from 'react';
import '../styles/home.css';

function Home() {
  const canvasRef = useRef(null);
  const homeRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const home = homeRef.current;

    if (!canvas || !home) return;

    const ctx = canvas.getContext('2d');

    let width = 0;
    let height = 0;
    let animationFrame;

    const ripples = [];

    const settings = {
      maxSize: 180,
      animationSpeed: 3.2,
      lineWidth: 1.5,
      blur: 5,
    };

    class Ripple {
      constructor(x, y, size = 6) {
        this.x = x;
        this.y = y;
        this.size = size;
        this.opacity = 0.75;
        this.speed = settings.animationSpeed;

        this.maxSize = settings.maxSize + Math.random() * 60;

        this.driftX = (Math.random() - 0.5) * 0.5;

        this.driftY = (Math.random() - 0.5) * 0.5;
      }

      update() {
        this.size += this.speed;

        this.x += this.driftX;
        this.y += this.driftY;

        this.opacity = 1 - this.size / this.maxSize;
      }

      draw() {
        if (this.opacity <= 0) return;

        /* Blue ripple */

        ctx.beginPath();

        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);

        ctx.strokeStyle = `rgba(
          88,
          160,
          255,
          ${this.opacity * 0.55}
        )`;

        ctx.lineWidth = settings.lineWidth;

        ctx.stroke();

        /* White water highlight */

        ctx.beginPath();

        ctx.arc(this.x - 2, this.y - 2, this.size * 0.96, 0, Math.PI * 2);

        ctx.strokeStyle = `rgba(
          255,
          255,
          255,
          ${this.opacity * 0.5}
        )`;

        ctx.lineWidth = 1;

        ctx.stroke();
      }

      finished() {
        return this.opacity <= 0 || this.size >= this.maxSize;
      }
    }

    /* =====================================
       RESIZE CANVAS
    ===================================== */

    const resizeCanvas = () => {
      const rect = home.getBoundingClientRect();

      width = rect.width;
      height = rect.height;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = width * dpr;
      canvas.height = height * dpr;

      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    /* =====================================
       MOUSE / WATER
    ===================================== */

    let previousX = null;
    let previousY = null;

    const handlePointerMove = (event) => {
      const rect = home.getBoundingClientRect();

      const x = event.clientX - rect.left;

      const y = event.clientY - rect.top;

      if (previousX === null || previousY === null) {
        previousX = x;
        previousY = y;

        ripples.push(new Ripple(x, y));

        return;
      }

      const dx = x - previousX;

      const dy = y - previousY;

      const distance = Math.sqrt(dx * dx + dy * dy);

      /*
        Lower number = more water ripples
      */

      if (distance > 5) {
        ripples.push(new Ripple(x, y));

        /*
          Secondary ripple gives the
          mouse movement more of a wake.
        */

        ripples.push(new Ripple(x - dx * 0.35, y - dy * 0.35, 3));

        previousX = x;
        previousY = y;
      }
    };

    const handlePointerLeave = () => {
      previousX = null;
      previousY = null;
    };

    /* =====================================
       BACKGROUND
    ===================================== */

    const drawBackground = () => {
      const base = ctx.createLinearGradient(0, 0, width, height);

      base.addColorStop(0, '#eaf4ff');

      base.addColorStop(0.25, '#f7fbff');

      base.addColorStop(0.5, '#ffffff');

      base.addColorStop(0.75, '#f4f9ff');

      base.addColorStop(1, '#e5f1ff');

      ctx.fillStyle = base;

      ctx.fillRect(0, 0, width, height);

      /* Bottom-left blue */

      const bottomLeft = ctx.createRadialGradient(
        0,
        height,
        0,
        0,
        height,
        Math.max(width, height) * 0.7
      );

      bottomLeft.addColorStop(0, 'rgba(40,125,255,0.78)');

      bottomLeft.addColorStop(0.28, 'rgba(82,155,255,0.48)');

      bottomLeft.addColorStop(0.6, 'rgba(165,210,255,0.18)');

      bottomLeft.addColorStop(1, 'rgba(255,255,255,0)');

      ctx.fillStyle = bottomLeft;

      ctx.fillRect(0, 0, width, height);

      /* Top-right blue */

      const topRight = ctx.createRadialGradient(
        width,
        0,
        0,
        width,
        0,
        Math.max(width, height) * 0.68
      );

      topRight.addColorStop(0, 'rgba(47,132,255,0.82)');

      topRight.addColorStop(0.3, 'rgba(91,162,255,0.5)');

      topRight.addColorStop(0.62, 'rgba(173,215,255,0.18)');

      topRight.addColorStop(1, 'rgba(255,255,255,0)');

      ctx.fillStyle = topRight;

      ctx.fillRect(0, 0, width, height);

      /* White center */

      const center = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        0,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.55
      );

      center.addColorStop(0, 'rgba(255,255,255,0.98)');

      center.addColorStop(0.45, 'rgba(255,255,255,0.88)');

      center.addColorStop(0.72, 'rgba(255,255,255,0.35)');

      center.addColorStop(1, 'rgba(255,255,255,0)');

      ctx.fillStyle = center;

      ctx.fillRect(0, 0, width, height);
    };

    /* =====================================
       ANIMATION LOOP
    ===================================== */

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      drawBackground();

      ctx.save();

      ctx.filter = `blur(${settings.blur}px)`;

      for (let i = ripples.length - 1; i >= 0; i--) {
        const ripple = ripples[i];

        ripple.update();
        ripple.draw();

        if (ripple.finished()) {
          ripples.splice(i, 1);
        }
      }

      ctx.restore();

      animationFrame = requestAnimationFrame(animate);
    };

    /* =====================================
       START
    ===================================== */

    resizeCanvas();

    home.addEventListener('pointermove', handlePointerMove);

    home.addEventListener('pointerleave', handlePointerLeave);

    window.addEventListener('resize', resizeCanvas);

    animationFrame = requestAnimationFrame(animate);

    /* =====================================
       CLEAN UP
    ===================================== */

    return () => {
      cancelAnimationFrame(animationFrame);

      home.removeEventListener('pointermove', handlePointerMove);

      home.removeEventListener('pointerleave', handlePointerLeave);

      window.removeEventListener('resize', resizeCanvas);
    };
  }, []);

  /* =======================================
     PAGE
  ======================================= */

  return (
    <main ref={homeRef} className="water-home">
      <canvas ref={canvasRef} className="water-canvas" aria-hidden="true" />

      <section className="water-hero">
        <div className="water-title-group">
          {/* WELCOME ANIMATION */}

          <div className="welcome-mask">
            <p className="water-intro">
              <span className="welcome-word welcome-word-1">Welcome</span>

              <span className="welcome-space">&nbsp;</span>

              <span className="welcome-word welcome-word-2">to</span>

              <span className="welcome-space">&nbsp;</span>

              <span className="welcome-word welcome-word-3">my</span>
            </p>
          </div>

          {/* MAIN TITLE */}

          <h1>Portfolio</h1>

          {/* CATEGORIES */}

          <p className="water-categories">
            Branding / Editorial /
            <br />
            Packaging
          </p>
        </div>
      </section>
    </main>
  );
}

export default Home;
