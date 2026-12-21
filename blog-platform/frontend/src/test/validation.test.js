import { describe, expect, it } from 'vitest';
import { passwordProblems } from '../utils/password';
import { isAllowedMapEmbed, isHttpsUrl } from '../utils/embeds';
import { EMPTY, fromPost, parseTags, toPayload, validateStory } from '../utils/storyForm';

describe('password policy', () => {
  it('accepts a strong password', () => {
    expect(passwordProblems('Travel!2026')).toHaveLength(0);
  });
  it('rejects long multi-byte passwords', () => {
    expect(passwordProblems('Aa1!' + 'é'.repeat(35)).map((r) => r.id)).toContain('length');
  });
  it('reports each missing rule', () => {
    expect(passwordProblems('short').map((r) => r.id)).toEqual(['length', 'upper', 'digit', 'symbol']);
  });
  it('rejects passwords longer than bcrypt can use', () => {
    expect(passwordProblems(`Aa1!${'x'.repeat(80)}`).map((r) => r.id)).toContain('length');
  });
});

describe('map embeds', () => {
  it('allows Google Maps and OpenStreetMap embed URLs only', () => {
    expect(isAllowedMapEmbed('https://www.google.com/maps/embed?pb=abc')).toBe(true);
    expect(isAllowedMapEmbed('https://www.openstreetmap.org/export/embed.html?bbox=1')).toBe(true);
    expect(isAllowedMapEmbed('http://www.google.com/maps/embed?pb=abc')).toBe(false);
    expect(isAllowedMapEmbed('https://evil.example/maps/embed')).toBe(false);
    expect(isAllowedMapEmbed('https://google.com.evil.example/maps/embed')).toBe(false);
    expect(isAllowedMapEmbed('javascript:alert(1)')).toBe(false);
  });
  it('detects https URLs', () => {
    expect(isHttpsUrl('https://a.b/c.jpg')).toBe(true);
    expect(isHttpsUrl('data:image/png;base64,AAAA')).toBe(false);
  });
});

describe('story form', () => {
  const valid = { ...EMPTY, title: 'Five days in Porto', content: 'x'.repeat(60) };

  it('passes a minimal valid story', () => {
    expect(validateStory(valid, { publishing: true })).toEqual({});
  });
  it('requires a title and enough content', () => {
    const errors = validateStory(EMPTY, { publishing: false });
    expect(errors.title).toBeTruthy();
    expect(errors.content).toBeTruthy();
  });
  it('requires alt text for a cover image when publishing, but not for drafts', () => {
    const form = { ...valid, coverImage: 'https://images.example/cover.jpg' };
    expect(validateStory(form, { publishing: true }).coverImageAlt).toBeTruthy();
    expect(validateStory(form, { publishing: false }).coverImageAlt).toBeUndefined();
  });
  it('rejects non-allowlisted map embeds', () => {
    expect(validateStory({ ...valid, mapEmbedUrl: 'https://evil.example/embed' }, { publishing: true }).mapEmbedUrl).toBeTruthy();
  });
  it('normalises tags and drops empty rows', () => {
    expect(parseTags('Food, food , hiking,,')).toEqual(['food', 'hiking']);
    const payload = toPayload({ ...valid, itineraryDays: [{ title: '', description: '' }, { title: 'Day one', description: '' }] }, true);
    expect(payload.itineraryDays).toEqual([{ title: 'Day one', description: '' }]);
    expect(payload.isDraft).toBe(true);
  });
  it('round-trips a stored post', () => {
    const form = fromPost({ title: 'T', content: 'C', tags: ['a', 'b'], destination: { country: 'portugal', city: 'porto' } });
    expect(form.tags).toBe('a, b');
    expect(form.country).toBe('Portugal');
  });
});
