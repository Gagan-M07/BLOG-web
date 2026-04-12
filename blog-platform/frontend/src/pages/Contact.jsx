/**
 * Contact Page
 */

import { useState } from 'react';
import styles from './StoryConnect.module.css';
import toast from 'react-hot-toast';
import apiClient from '../api/client';

export default function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const contactCards = [
    {
      icon: '📮',
      title: 'General Inquiries',
      detail: 'hello@wanderworld.travel',
      hint: 'Questions, partnerships, and collaborations'
    },
    {
      icon: '🧭',
      title: 'Contributor Desk',
      detail: 'stories@wanderworld.travel',
      hint: 'Pitch destination guides and travel essays'
    },
    {
      icon: '⏱️',
      title: 'Response Time',
      detail: 'Within 24-48 hours',
      hint: 'Monday to Friday support window'
    }
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const response = await apiClient.post('/contact', formData);
      if (response?.success) {
        toast.success('Message sent! We will get back to you soon.');
        setFormData({ name: '', email: '', subject: '', message: '' });
      } else {
        toast.error(response?.message || 'Unable to send message right now.');
      }
    } catch (error) {
      toast.error(error?.message || 'Unable to send message right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <section className={`${styles.hero} ${styles.connectHero}`}>
        <div className={styles.heroOverlay}></div>
        <div className={styles.heroContent}>
          <p className={styles.heroKicker}>Connect</p>
          <h1 className={styles.heroTitle}>Let’s plan something remarkable</h1>
          <p className={styles.heroSubtitle}>
            Reach out for collaborations, story submissions, destination partnerships, or editorial inquiries.
          </p>
        </div>
      </section>

      <div className={styles.contentWrap}>
        <section className={styles.connectLayout}>
          <aside className={styles.contactRail}>
            {contactCards.map((card) => (
              <article key={card.title} className={styles.contactInfoCard}>
                <span className={styles.contactIcon}>{card.icon}</span>
                <h3>{card.title}</h3>
                <p className={styles.contactDetail}>{card.detail}</p>
                <p className={styles.contactHint}>{card.hint}</p>
              </article>
            ))}

            <div className={styles.socialMini}>
              <h4>Follow Wander World</h4>
              <p>Instagram • YouTube • X • Pinterest</p>
            </div>
          </aside>

          <div className={styles.formPanel}>
            <h3>Send us a message</h3>
            <p>Tell us what you need and our team will reply shortly.</p>

            <form onSubmit={handleSubmit} className={styles.contactForm}>
              <div className={styles.formRow}>
                <div className={styles.formField}>
                  <label htmlFor="name">Name *</label>
                  <input
                    id="name"
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Your name"
                    required
                  />
                </div>

                <div className={styles.formField}>
                  <label htmlFor="email">Email *</label>
                  <input
                    id="email"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="your@email.com"
                    required
                  />
                </div>
              </div>

              <div className={styles.formField}>
                <label htmlFor="subject">Subject *</label>
                <input
                  id="subject"
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder="What is this about?"
                  required
                />
              </div>

              <div className={styles.formField}>
                <label htmlFor="message">Message *</label>
                <textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Tell us a bit more..."
                  rows="6"
                  required
                />
              </div>

              <div className={styles.formActions}>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`${styles.btn} ${styles.primaryBtn}`}
                >
                  {isSubmitting ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </form>
          </div>
        </section>

        <section className={styles.faqPanel}>
          <h3>Quick Answers</h3>
          <details>
            <summary>Can I submit my own travel story?</summary>
            <p>Yes, absolutely. Use the form above and select a contributor-focused subject.</p>
          </details>
          <details>
            <summary>Do you accept brand collaborations?</summary>
            <p>Yes. We review all tourism, hospitality, and destination partnership requests.</p>
          </details>
          <details>
            <summary>How soon will I hear back?</summary>
            <p>Most inquiries receive a response within 24-48 hours on business days.</p>
          </details>
        </section>
      </div>
    </div>
  );
}


