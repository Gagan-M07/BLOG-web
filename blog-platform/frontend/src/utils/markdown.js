export const slugifyHeading = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60);

/** Extracts ## and ### headings from Markdown for a table of contents. */
export const extractHeadings = (markdown) =>
  String(markdown || '')
    .split('\n')
    .map((line) => /^(#{1,3})\s+(.+?)\s*#*$/.exec(line.trim()))
    .filter(Boolean)
    .map(([, hashes, text]) => {
      const clean = text.replace(/[*_`[\]]/g, '');
      return { level: hashes.length === 3 ? 3 : 2, text: clean, id: slugifyHeading(clean) };
    });
