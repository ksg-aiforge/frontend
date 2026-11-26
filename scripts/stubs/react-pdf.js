// Jest mock for react-pdf (pdfjs needs canvas and a worker, neither exists in jsdom).
const React = require('react');
module.exports = {
  pdfjs: { GlobalWorkerOptions: {}, version: 'mock' },
  Document: ({ children }) => React.createElement('div', { 'data-testid': 'pdf-document' }, children),
  Page: () => React.createElement('div', { 'data-testid': 'pdf-page' }),
};
