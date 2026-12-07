import '../styles/layout.css';

function Footer() {
  return (
    <footer className="minimal-footer">
      <div className="minimal-socials">
        <a
          href="https://www.instagram.com/qreativedesigner/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram"
        >
          <i className="fa-brands fa-instagram" />
        </a>

        <a
          href="https://www.linkedin.com/in/qreativegraphicdesigner/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="LinkedIn"
        >
          <i className="fa-brands fa-linkedin" />
        </a>

        <a href="mailto:qreativedesigner@gmail.com" aria-label="Email">
          <i className="fa-solid fa-envelope" />
        </a>
      </div>

      <p>© {new Date().getFullYear()} QreativeDesign</p>
    </footer>
  );
}

export default Footer;
