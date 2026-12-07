import ProjectCard from '../components/ProjectCard';
import { projects } from '../data/projects';
import '../styles/projects.css';

function Projects() {
  return (
    <main className="projects-page">
      {/* =====================================
          BACKGROUND DECORATION
      ===================================== */}

      <div className="projects-bg projects-bg-left" aria-hidden="true" />

      <div className="projects-bg projects-bg-right" aria-hidden="true" />

      {/* =====================================
          PAGE CONTENT
      ===================================== */}

      <section className="projects-container">
        {/* HEADER */}

        <header className="projects-header">
          <p className="projects-eyebrow">SELECTED WORK</p>

          <h1>Projects</h1>

          <p className="projects-intro">
            A selection of branding, editorial, packaging and visual design
            projects.
          </p>
        </header>

        {/* PROJECT GRID */}

        <div className="projects-grid">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </section>
    </main>
  );
}

export default Projects;
