import { useState } from 'react';
import '../styles/contact.css';

function Contact() {
  const [isHuman, setIsHuman] = useState(false);
  const [status, setStatus] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!isHuman) {
      setStatus('Please confirm that you are not a robot.');
      return;
    }

    const form = event.currentTarget;
    const formData = new FormData(form);

    setStatus('Sending...');

    try {
      const response = await fetch('https://formspree.io/f/mgvykppw', {
        method: 'POST',
        body: formData,
        headers: {
          Accept: 'application/json',
        },
      });

      if (response.ok) {
        form.reset();
        setIsHuman(false);
        setStatus('Message sent successfully. Thank you!');
      } else {
        setStatus('Something went wrong. Please try again.');
      }
    } catch {
      setStatus('Something went wrong. Please try again.');
    }
  };

  return (
    <main className="contact-page">
      {/* =====================================
          BACKGROUND DECORATION
      ===================================== */}

      <div className="contact-bg contact-bg-left" aria-hidden="true" />

      <div className="contact-bg contact-bg-right" aria-hidden="true" />

      {/* =====================================
          MAIN CONTENT
      ===================================== */}

      <section className="contact-container">
        {/* =================================
            LEFT SIDE
        ================================= */}

        <div className="contact-intro">
          <p className="contact-eyebrow">CONTACT</p>

          <h1>
            Let&apos;s
            <br />
            work together.
          </h1>

          <p className="contact-description">
            Have a project in mind, a collaboration idea or just want to say
            hello? I&apos;d love to hear from you.
          </p>

          <a href="mailto:tranquynhnhu883@gmail.com" className="contact-email">
            tranquynhnhu883@gmail.com
          </a>
        </div>

        {/* =================================
            CONTACT FORM
        ================================= */}

        <div className="contact-form-wrapper">
          <div className="contact-form-heading">
            <span>01</span>

            <p>SEND A MESSAGE</p>
          </div>

          <form className="contact-form" onSubmit={handleSubmit}>
            {/* NAME */}

            <div className="contact-field">
              <label htmlFor="name">Name</label>

              <input
                id="name"
                name="name"
                type="text"
                placeholder="Your name"
                required
              />
            </div>

            {/* SUBJECT */}

            <div className="contact-field">
              <label htmlFor="subject">Subject</label>

              <input
                id="subject"
                name="subject"
                type="text"
                placeholder="What would you like to talk about?"
                required
              />
            </div>

            {/* MESSAGE */}

            <div className="contact-field">
              <label htmlFor="message">Message</label>

              <textarea
                id="message"
                name="message"
                placeholder="Tell me a little about your project..."
                rows="4"
                required
              />
            </div>

            {/* HUMAN CONFIRMATION */}

            <button
              type="button"
              className={`human-check ${isHuman ? 'human-check-active' : ''}`}
              onClick={() => setIsHuman((current) => !current)}
              aria-pressed={isHuman}
            >
              <span className="human-check-box">
                {isHuman && <span className="human-check-tick">✓</span>}
              </span>

              <span>I&apos;m not a robot</span>
            </button>

            {/* SUBMIT */}

            <div className="contact-submit-row">
              <button type="submit" className="contact-submit">
                Send message
                <span aria-hidden="true">↗</span>
              </button>

              {status && <p className="contact-status">{status}</p>}
            </div>
          </form>
        </div>
      </section>
    </main>
  );
}

export default Contact;
