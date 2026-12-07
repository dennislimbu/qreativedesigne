import { useRef } from 'react';
import WaterRipple from '../components/WaterRipple';
import '../styles/home.css';

function Home() {
  const titleRef = useRef(null);

  return (
    <main className="minimal-home">
      <WaterRipple textRef={titleRef} />

      <section className="home-hero-minimal">
        <div className="home-title-wrap" ref={titleRef}>
          <p className="home-intro">Welcome to my</p>

          <h1>Portfolio</h1>

          <p className="home-categories">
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
