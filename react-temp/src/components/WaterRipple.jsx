import { useEffect, useRef } from 'react';
import { createWaterRipple } from '../lib/waterRipple';

/**
 * Fills its parent with an interactive water surface. Text inside the element
 * passed as `textRef` is drawn under the water, so it bends with the ripples.
 * While the effect runs, the parent gets the class "is-rippling" (used in CSS
 * to hide the real text, which stays in the page for screen readers and SEO).
 * If the effect can't run, nothing changes and the normal page shows.
 */
function WaterRipple({ textRef, options }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = canvas?.parentElement;
    if (!container) return undefined;

    const destroy = createWaterRipple({
      canvas,
      container,
      textRoot: textRef?.current ?? null,
      options,
    });
    if (!destroy) return undefined;

    container.classList.add('is-rippling');
    return () => {
      container.classList.remove('is-rippling');
      destroy();
    };
  }, [textRef, options]);

  return <canvas ref={canvasRef} className="water-ripple-canvas" aria-hidden="true" />;
}

export default WaterRipple;
