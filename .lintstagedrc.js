/**
 * Lint-Staged Configuration
 * Runs linters on staged files before commit.
 */

module.exports = {
  // TypeScript and TSX files
  '**/*.{ts,tsx}': ['eslint --fix', 'prettier --write'],

  // JavaScript files (if any)
  '**/*.{js,jsx,mjs}': ['eslint --fix', 'prettier --write'],

  // JSON, YAML, and Markdown files
  '**/*.{json,yaml,yml,md}': ['prettier --write'],
};
