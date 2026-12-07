import Pond from '../components/Pond';
import { projects } from '../data/projects';
import '../styles/home.css';

// Small copies of each cover live in /images/home/pond/<slug>.webp
// (the originals are far too big to load on the home page).
// Shorter names for the floating labels (falls back to the project title).
const shortTitles = {
  'vietnamese-typography': 'Vietnamese Typography',
  'lens-and-lydia': 'Lens & Lydia',
  'vast-collective': 'Vast Collective',
};

const pondItems = projects
  .filter((p) => p.slug && p.cover)
  .map((p) => ({
    title: shortTitles[p.slug] || p.title,
    href: `/projects/${p.slug}`,
    image: `/images/home/pond/${p.slug}.webp`,
  }));

const stickers = [
  { src: '/images/home/pond/sticker-Stamp.webp', className: 'pond-sticker--stamp' },
];

function Home() {
  return (
    <main className="pond-home">
      <Pond items={pondItems} stickers={stickers}>
        <section className="pond-hero">
          {/* sized to the word "Portfolio" so the lines above and below
              can line up with its left and right edges */}
          <div className="pond-hero-title">
            <p className="home-intro">Welcome to my</p>
            <h1>Portfolio</h1>
            <p className="home-categories">Branding / Editorial / Packaging</p>
          </div>
        </section>
      </Pond>
    </main>
  );
}

export default Home;
