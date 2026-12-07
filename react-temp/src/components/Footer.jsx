import { contactEmail, socials } from '../data/contact';

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-links">
        {socials.map((s) => (
          <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.name}>
            <i className={`${s.icon} footer-icon`}></i>
          </a>
        ))}
        <a href={`mailto:${contactEmail}`} aria-label="Email">
          <i className="fa-regular fa-envelope footer-icon"></i>
        </a>
      </div>
      <small>© {new Date().getFullYear()} QreativeDesign</small>
    </footer>
  );
}

export default Footer;
