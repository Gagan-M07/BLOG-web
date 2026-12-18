import { useState } from 'react';
import api, { errorMessage, fieldErrors } from '../api/client';
import Seo from '../components/Seo';
import TextField from '../components/TextField';
import { useAuth } from '../hooks/useAuth';
import styles from './Static.module.css';

const empty = { name: '', email: '', subject: '', message: '', website: '' };

export default function Contact() {
  const { user } = useAuth();
  const [form, setForm] = useState({ ...empty, name: user?.name || '', email: user?.email || '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: null, message: '' });
  const [busy, setBusy] = useState(false);

  const update = (event) => setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your name';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Enter a valid email address so we can reply';
    if (form.subject.trim().length < 4) next.subject = 'Add a short subject (at least 4 characters)';
    if (form.message.trim().length < 10) next.message = 'Write at least 10 characters';
    return next;
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    setStatus({ type: null, message: '' });
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const data = await api.post('/contact', form);
      setStatus({ type: 'success', message: data.message || 'Thanks. Your message has been sent.' });
      setForm({ ...empty, name: form.name, email: form.email });
    } catch (error) {
      setErrors(fieldErrors(error));
      setStatus({ type: 'error', message: errorMessage(error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <Seo title="Contact" description="Send a question, correction or idea to the Wander World editors." />
      <header className={styles.header}>
        <p className="kicker">Contact</p>
        <h1 className="page-title">Write to the editors</h1>
        <p className="lede">Corrections, questions about a story, or an idea for something we should cover. We read every message.</p>
      </header>
      <div className={styles.body}>
        <form className="form-stack" onSubmit={submit} noValidate style={{ maxWidth: '36rem' }}>
          {status.message ? (
            <p className={`notice ${status.type === 'success' ? 'notice-success' : 'notice-error'}`} role={status.type === 'success' ? 'status' : 'alert'}>
              {status.message}
            </p>
          ) : null}
          <div className="form-row">
            <TextField label="Name" name="name" autoComplete="name" value={form.name} onChange={update} error={errors.name} maxLength={80} required />
            <TextField label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={update} error={errors.email} required />
          </div>
          <TextField label="Subject" name="subject" value={form.subject} onChange={update} error={errors.subject} maxLength={140} required />
          <TextField
            as="textarea"
            label="Message"
            name="message"
            rows={8}
            value={form.message}
            onChange={update}
            error={errors.message}
            maxLength={2000}
            hint={`${form.message.length} / 2000 characters`}
            required
          />
          {/* Honeypot: hidden from people and assistive technology, often filled in by bots. */}
          <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
            <label htmlFor="contact-website">Leave this field empty</label>
            <input id="contact-website" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={update} />
          </div>
          <div>
            <button type="submit" className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
          </div>
        </form>
        <aside className={styles.aside}>
          <div>
            <h2>What happens next</h2>
            <p>Your message goes to the editors by email. We use your address only to reply.</p>
          </div>
          <div>
            <h2>Reporting a comment or story</h2>
            <p>Include the link to the page and a short note on what is wrong. See the <a className="text-link" href="/guidelines">community guidelines</a>.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
