import '../styles/about.css';

function About() {
  return (
    <main className="about-page">
      {/* =====================================
          BACKGROUND DECORATION
      ===================================== */}

      <div className="about-bg about-bg-left" aria-hidden="true" />

      <div className="about-bg about-bg-right" aria-hidden="true" />

      <div className="about-bg about-bg-center" aria-hidden="true" />

      {/* =====================================
          ABOUT CONTENT
      ===================================== */}

      <section className="about-container">
        {/* PAGE TITLE */}

        <header className="about-header">
          <p className="about-eyebrow">ABOUT</p>

          <h1>About me</h1>
        </header>

        {/* =====================================
            MAIN GRID
        ===================================== */}

        <div className="about-content">
          {/* ===================================
              LEFT SIDE
          =================================== */}

          <div className="about-left">
            {/* TEXT */}

            <div className="about-text">
              <h2>Hi, I’m Quynh-Nhu!</h2>

              <p>
                I’m a creative and passionate graphic designer with a love for
                visual storytelling and bringing ideas to life.
              </p>

              <p>
                My work focuses on branding, editorial design, packaging and
                visual identity, with an emphasis on thoughtful ideas, strong
                typography and memorable visual experiences.
              </p>

              <a
                href="mailto:tranquynhnhu883@gmail.com"
                className="about-email"
              >
                tranquynhnhu883@gmail.com
              </a>
            </div>

            {/* MAIN PHOTO */}

            <div className="about-image">
              <img src="/images/about/Me.jpg" alt="Quynh-Nhu" />
            </div>
          </div>

          {/* ===================================
              RIGHT SIDE
          =================================== */}

          <aside className="about-right">
            {/* =================================
                SOFTWARE
            ================================= */}

            <div className="about-skill-group">
              <p className="about-section-number">01</p>

              <h3>Software</h3>

              <div className="software-grid">
                {/* ILLUSTRATOR */}

                <div className="software-item">
                  <div className="software-logo">
                    <img
                      src="/images/about/adobe_Illustrator_Logo.png"
                      alt="Adobe Illustrator"
                    />
                  </div>

                  <p>Illustrator</p>
                </div>

                {/* PHOTOSHOP */}

                <div className="software-item">
                  <div className="software-logo">
                    <img
                      src="/images/about/adobe_Photoshop_logo.png"
                      alt="Adobe Photoshop"
                    />
                  </div>

                  <p>Photoshop</p>
                </div>

                {/* INDESIGN */}

                <div className="software-item">
                  <div className="software-logo">
                    <img
                      src="/images/about/Adobe_primerPro_logo.png"
                      alt="Adobe Premiere Pro"
                    />
                  </div>

                  <p>Premiere Pro</p>
                </div>

                {/* AFTER EFFECTS */}

                <div className="software-item">
                  <div className="software-logo">
                    <img
                      src="/images/about/adobe-ID-logo.png"
                      alt="Adobe InDesign"
                    />
                  </div>

                  <p>InDesign</p>
                </div>
              </div>
            </div>

            {/* =================================
                SKILLS
            ================================= */}

            <div className="about-skill-group">
              <p className="about-section-number">02</p>

              <h3>Skills</h3>

              <div className="skills-list">
                <span>Brand Identity</span>

                <span>Typography</span>

                <span>Editorial Design</span>

                <span>Packaging</span>

                <span>Illustration</span>

                <span>Motion Graphics</span>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}

export default About;
