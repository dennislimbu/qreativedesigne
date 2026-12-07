import { NavLink, Link } from 'react-router-dom';
import '../styles/layout.css';

function Navbar() {
  return (
    <header className="site-header">
      <nav className="minimal-nav">
        <Link to="/" className="minimal-logo" aria-label="Home">
          <img src="/images/home/logo/Q.png" alt="QreativeDesign" />
        </Link>

        <div className="minimal-nav-links">
          <NavLink
            to="/projects"
            className={({ isActive }) => (isActive ? 'nav-active' : '')}
          >
            Projects
          </NavLink>

          <NavLink
            to="/about"
            className={({ isActive }) => (isActive ? 'nav-active' : '')}
          >
            About
          </NavLink>

          <NavLink
            to="/contact"
            className={({ isActive }) => (isActive ? 'nav-active' : '')}
          >
            Contact
          </NavLink>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
