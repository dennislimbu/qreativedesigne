import '../styles/about.css';

// Software tiles. To add one, copy a line: `short` is the letters on the
// tile, `bg` / `fg` its background and letter colours.
const skills = [
  { name: 'Adobe Photoshop', short: 'Ps', bg: '#001e36', fg: '#31a8ff' },
  { name: 'Adobe InDesign', short: 'Id', bg: '#49021f', fg: '#ff3366' },
  { name: 'Adobe Illustrator', short: 'Ai', bg: '#330000', fg: '#ff9a00' },
  { name: 'Adobe Premiere Pro', short: 'Pr', bg: '#00005b', fg: '#9999ff' },
];

function About() {
  return (
    <main className="about-page">
      <h1 className="about-title">About me</h1>

      <div className="about-grid">
        <section className="about-text" aria-label="Introduction">
          <p className="about-hello">Hi, I’m Quynh-Nhu!</p>
          <p>
            A creative, passionate graphic designer who has a love for visual
            storytelling that brings ideas to life.
          </p>
          <p>
            I’m drawn to the city’s energy, love getting lost in games and books,
            and always welcome a dog’s company.
          </p>

          <figure className="about-photo">
            <img src="/images/about/me-portrait.webp" alt="Caricature drawing of Quynh-Nhu" />
          </figure>
        </section>

        <section className="about-skills" aria-labelledby="skills-heading">
          <h2 id="skills-heading" className="about-skills-title">Software / Skills</h2>
          <ul className="skill-grid">
            {skills.map((s) => (
              <li key={s.short} className="skill">
                <span
                  className="skill-tile"
                  style={{ '--tile-bg': s.bg, '--tile-fg': s.fg }}
                  aria-hidden="true"
                >
                  {s.short}
                </span>
                <span className="skill-name">{s.name.replace('Adobe ', '')}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}

export default About;
