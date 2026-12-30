import * as matchers from '@testing-library/jest-dom/matchers';
import { cleanup } from '@testing-library/react';
import { afterEach, expect } from 'vitest';

// Not `jest-dom/vitest`: from a lowercase drive letter on Windows it loads a second copy of Vitest and adds nothing.
expect.extend(matchers);

afterEach(() => {
  cleanup();
  localStorage.clear();
});
