import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createPond } from '../lib/pond';

/**
 * Interactive pond: each project's cover swims under the water with a
 * floating label that links to the project. Anything passed as children
 * (the title) sits on top of the water.
 */
function Pond({ items, stickers = [], children }) {
  const pondRef = useRef(null);
  const labelRefs = useRef([]);
  const stickerRefs = useRef([]);
  const navigate = useNavigate();

  useEffect(() => {
    const container = pondRef.current;
    if (!container) return undefined;
    return createPond({
      container,
      cards: items.map((item, i) => ({ src: item.image, label: labelRefs.current[i] })),
      floaters: stickerRefs.current.filter(Boolean),
      // clicking/tapping a card opens its project
      onSelect: (i) => navigate(items[i].href),
    });
  }, [items, navigate]);

  return (
    <div className="pond" ref={pondRef}>
      {stickers.map((s, i) => (
        <img
          key={s.src}
          ref={(el) => { stickerRefs.current[i] = el; }}
          src={s.src}
          alt=""
          className={`pond-sticker ${s.className || ''}`}
          draggable="false"
        />
      ))}

      <nav className="pond-labels" aria-label="Projects">
        {items.map((item, i) => (
          <Link
            key={item.href}
            to={item.href}
            ref={(el) => { labelRefs.current[i] = el; }}
            className="pond-label"
          >
            {item.title} <span aria-hidden="true">↗</span>
          </Link>
        ))}
      </nav>

      {children}

      <p className="pond-hint" aria-hidden="true">move through the water · tap a project to open it</p>
    </div>
  );
}

export default Pond;
