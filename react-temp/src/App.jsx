import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';

import Navbar from './components/Navbar';
import Footer from './components/Footer';

import Home from './pages/Home';
import About from './pages/About';
import Projects from './pages/Projects';
import Contact from './pages/Contact';
import ProjectDetail from './pages/ProjectDetail';
import { projects } from './data/projects';

const SITE_NAME = 'QreativeDesign';

// Browser tab title for each page
function pageTitle(pathname) {
  if (pathname === '/') return SITE_NAME;
  const slug = pathname.split('/')[2];
  if (pathname.startsWith('/projects/') && slug) {
    const project = projects.find((p) => p.slug === slug);
    return `${project ? project.title : 'Project'} · ${SITE_NAME}`;
  }
  const names = { '/about': 'About', '/projects': 'Projects', '/contact': 'Contact' };
  return `${names[pathname] || 'Page'} · ${SITE_NAME}`;
}

// Marks the page with the current route (e.g. "route-home") so the navbar and
// footer can float over the pond on the home page, sets the tab title, and
// scrolls to the top on every page change.
function RouteEffects() {
  const { pathname } = useLocation();

  useEffect(() => {
    const name = pathname === '/' ? 'home' : pathname.split('/')[1];
    document.body.classList.add(`route-${name}`);
    document.title = pageTitle(pathname);
    window.scrollTo(0, 0);
    return () => document.body.classList.remove(`route-${name}`);
  }, [pathname]);

  return null;
}

function App() {
  return (
    <BrowserRouter>
      <RouteEffects />
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/:slug" element={<ProjectDetail />} />
        <Route path="/contact" element={<Contact />} />
      </Routes>

      <Footer />
    </BrowserRouter>
  );
}

export default App;
