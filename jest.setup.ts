/**
 * Jest Test Environment Setup
 * Loaded before each test file runs.
 */

import 'whatwg-fetch'; // Polyfill fetch for Node.js tests
import '@testing-library/jest-dom';

// Type declarations for jest-openapi matchers
// This extends Jest's expect with OpenAPI validation matchers
declare global {
  namespace jest {
    interface Matchers<R> {
      toSatisfyApiSpec(): R;
      toSatisfySchemaInApiSpec(schemaName: string): R;
    }
  }
}


// Add custom matchers for React Testing Library
// @testing-library/jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)

// Environment variables for tests
(process.env as any).NODE_ENV = 'test';

// Suppress console warnings in tests (optional, can be removed if needed)
const originalWarn = console.warn;
const originalError = console.error;

beforeAll(() => {
  console.warn = (...args: unknown[]) => {
    // Suppress specific warnings if needed
    const message = args[0]?.toString() || '';
    if (message.includes('Warning: ReactDOM.render')) return;
    originalWarn.apply(console, args);
  };

  console.error = (...args: unknown[]) => {
    // Suppress specific errors if needed
    const message = args[0]?.toString() || '';
    if (message.includes('Not implemented: HTMLFormElement.prototype.submit')) return;
    originalError.apply(console, args);
  };
});

afterAll(() => {
  console.warn = originalWarn;
  console.error = originalError;
});
