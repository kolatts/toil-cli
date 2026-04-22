import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('package executable metadata', () => {
  it('exposes toil as the executable command', () => {
    const packageJson = JSON.parse(readFileSync('package.json', 'utf8')) as {
      bin?: Record<string, string>;
    };

    expect(packageJson.bin?.toil).toBe('./dist/cli.js');
    expect(packageJson.bin?.pncli).toBeUndefined();
  });
});
