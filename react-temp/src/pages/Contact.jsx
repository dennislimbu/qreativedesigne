import { useState } from 'react';
import { contactEmail, socials, formspreeEndpoint } from '../data/contact';
import '../styles/contact.css';

const EMPTY = { firstName: '', lastName: '', email: '', message: '', _gotcha: '' };
const MAX_MESSAGE = 650;

function Contact() {
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState({ type: '', text: '' });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status.type === 'sending') return;

    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    const email = form.email.trim();
    const message = form.message.trim();

    if (!email || !message) {
      setStatus({ type: 'error', text: 'Please add your email and a message.' });
      return;
    }

    setStatus({ type: 'sending', text: 'Sending…' });
    const name = [firstName, lastName].filter(Boolean).join(' ');

    try {
      const response = await fetch(formspreeEndpoint, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email, // Formspree uses this as the reply-to address
          message,
          _subject: `New message from ${name || email} via the portfolio`,
          _gotcha: form._gotcha, // hidden spam trap: bots fill it, people don't
        }),
      });

      if (!response.ok) throw new Error('Request failed');
      setStatus({ type: 'success', text: 'Thank you! Your message has been sent.' });
      setForm(EMPTY);
    } catch {
      setStatus({
        type: 'error',
        text: `Sorry, something went wrong. Please try again, or email ${contactEmail}.`,
      });
    }
  };

  return (
    <main className="contact-page">
      <div className="contact-layout">
        {/* Left: intro and details */}
        <section className="contact-intro">
          <h1>Get in Touch</h1>
          <p className="contact-lead">I’d like to hear from you!</p>
          <p className="contact-text">
            If you have any inquiries, a project in mind, or just want to say hi,
            please use the contact form.
          </p>

          <ul className="contact-details">
            <li>
              <i className="fa-regular fa-envelope" aria-hidden="true"></i>
              <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
            </li>
            <li>
              <i className="fa-regular fa-thumbs-up" aria-hidden="true"></i>
              <span className="contact-socials">
                {socials.map((s) => (
                  <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.name}>
                    <i className={s.icon}></i>
                  </a>
                ))}
              </span>
            </li>
          </ul>
        </section>

        {/* Right: form */}
        <form className="contact-form" onSubmit={handleSubmit} noValidate={false}>
          <div className="contact-row">
            <div className="field-theme">
              <label htmlFor="firstName">First Name</label>
              <input id="firstName" name="firstName" type="text" autoComplete="given-name"
                value={form.firstName} onChange={handleChange} />
            </div>
            <div className="field-theme">
              <label htmlFor="lastName">Last Name</label>
              <input id="lastName" name="lastName" type="text" autoComplete="family-name"
                value={form.lastName} onChange={handleChange} />
            </div>
          </div>

          <div className="field-theme">
            <label htmlFor="email">Email *</label>
            <input id="email" name="email" type="email" autoComplete="email" required
              value={form.email} onChange={handleChange} />
          </div>

          <div className="field-theme">
            <label htmlFor="message">Message *</label>
            <textarea id="message" name="message" rows="5" maxLength={MAX_MESSAGE} required
              value={form.message} onChange={handleChange} />
            <span className="contact-count">{form.message.length}/{MAX_MESSAGE}</span>
          </div>

          {/* Spam trap, hidden from people and screen readers */}
          <input type="text" name="_gotcha" tabIndex="-1" autoComplete="off" aria-hidden="true"
            className="contact-trap" value={form._gotcha} onChange={handleChange} />

          <div className="contact-actions">
            <p className={`contact-status ${status.type}`} role="status" aria-live="polite">
              {status.text}
            </p>
            <button type="submit" className="btn-theme" disabled={status.type === 'sending'}>
              Send
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

export default Contact;
