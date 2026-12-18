/** Mirrors the API's password policy so people see problems before submitting. */
export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters, at most 72 bytes', test: (v) => [...v].length >= 8 && new TextEncoder().encode(v).length <= 72 },
  { id: 'lower', label: 'A lowercase letter', test: (v) => /[a-z]/.test(v) },
  { id: 'upper', label: 'An uppercase letter', test: (v) => /[A-Z]/.test(v) },
  { id: 'digit', label: 'A number', test: (v) => /\d/.test(v) },
  { id: 'symbol', label: 'A symbol such as ! ? # or %', test: (v) => /[^A-Za-z0-9]/.test(v) }
];

export const passwordProblems = (value = '') => PASSWORD_RULES.filter((rule) => !rule.test(value));
