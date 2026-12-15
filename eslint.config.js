import globals from 'globals';
export default [
  { ignores: ['vendor/**', 'dist/**'] },
  {
    files: ['src/**/*.js', 'tests/**/*.js', 'scripts/**/*.js'],
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['error', { args: 'after-used', ignoreRestSiblings: true }],
      'no-const-assign': 'error',
      'no-dupe-keys': 'error',
      'no-dupe-args': 'error',
      'no-unreachable': 'error',
      'no-global-assign': 'error',
      'no-implicit-globals': 'error',
      'no-import-assign': 'error',
    },
  },
  { files: ['src/**/*.js'], languageOptions: { globals: globals.browser } },
  { files: ['tests/**/*.js', 'scripts/**/*.js'], languageOptions: { globals: globals.node } },
  { files: ['tests/browser.test.js'], languageOptions: { globals: { document: 'readonly' } } },
];
