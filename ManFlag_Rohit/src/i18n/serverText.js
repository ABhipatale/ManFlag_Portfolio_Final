const PATTERNS = [
  [/^Only (\d+) left$/, "Only {n} left", ["n"]],
  [/^Insufficient stock for (.+)\. Only (\d+) available\.$/, "Only {n} of {name} available.", ["name", "n"]],
];

/** Shows a message from the server in the visitor's language. Unknown messages stay as they came. */
export const serverText = (t, text) => {
  for (const [pattern, key, names] of PATTERNS) {
    const found = String(text || "").match(pattern);
    if (found) return t(key, Object.fromEntries(names.map((name, i) => [name, found[i + 1]])));
  }
  return t(text);
};
