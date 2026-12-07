import { useEffect, useState } from 'react';
import { skills } from '../data/skills';
import '../styles/about.css';

// Counts up from 0 to `value` (skipped for reduced-motion visitors).
const prefersReducedMotion = () =>
  !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function CountUp({ value, duration = 900 }) {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0));

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    let raf = 0;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      setShown(Math.round(value * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return <>{shown}</>;
}

function SkillPanel({ skill }) {
  return (
    <div className="skill-panel" id="skill-panel" role="region" aria-live="polite" aria-label={`${skill.name} skill level`}>
      <div className="skill-panel-head">
        <h3>{skill.name}</h3>
        <span className="skill-score">
          <span className="skill-percent"><CountUp value={skill.level} />%</span>
          <span className="skill-rating">{skill.rating}</span>
        </span>
      </div>
      <p className="skill-years">{skill.years}</p>

      <div className="skill-bar skill-bar--main" role="meter" aria-valuemin={0} aria-valuemax={100}
        aria-valuenow={skill.level} aria-label="Overall">
        <span className="skill-bar-fill" style={{ '--level': `${skill.level}%` }} />
      </div>

      <ul className="skill-areas">
        {skill.areas.map((a, i) => (
          <li key={a.name}>
            <span className="skill-area-name">{a.name}</span>
            <div className="skill-bar" role="meter" aria-valuemin={0} aria-valuemax={100}
              aria-valuenow={a.level} aria-label={a.name}>
              <span className="skill-bar-fill" style={{ '--level': `${a.level}%`, '--delay': `${0.15 + i * 0.12}s` }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function About() {
  const [activeId, setActiveId] = useState(skills[0].id);
  const active = skills.find((s) => s.id === activeId);

  return (
    <main className="about-page">
      <h1 className="about-title">About me</h1>

      <div className="about-grid">
        <section className="about-intro" aria-label="Introduction">
          <h2 className="about-col-label">Hello</h2>
          <p className="about-hello">Hi, I’m Quynh-Nhu!</p>
          <p>
            A creative, passionate graphic designer who has a love for visual
            storytelling that brings ideas to life.
          </p>
          <p>
            I’m drawn to the city’s energy, love getting lost in games and books,
            and always welcome a dog’s company.
          </p>
        </section>

        <section className="about-skills" aria-labelledby="skills-heading">
          <h2 id="skills-heading" className="about-col-label">Software / Skills</h2>

          <div className="skill-tiles" role="group" aria-label="Choose a program">
            {skills.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`skill-tile ${s.id === activeId ? 'is-active' : ''}`}
                style={{ '--tile-bg': s.bg, '--tile-fg': s.fg }}
                aria-pressed={s.id === activeId}
                aria-controls="skill-panel"
                onClick={() => setActiveId(s.id)}
              >
                <span className="skill-tile-icon" aria-hidden="true">{s.short}</span>
                <span className="skill-tile-name">{s.name.replace('Adobe ', '')}</span>
              </button>
            ))}
          </div>

          {/* key makes the bars re-animate each time a program is chosen */}
          <SkillPanel key={active.id} skill={active} />
        </section>
      </div>
    </main>
  );
}

export default About;
