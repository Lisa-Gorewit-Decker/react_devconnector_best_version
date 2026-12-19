import { createRequire } from 'module';
import { spawnSync } from 'child_process';

const { Minimatch, minimatch } = createRequire(require.resolve('nodemon'))(
  'minimatch'
);

describe('minimatch GHSA-g3hv-75wg-m249 regression', () => {
  test('bounds globparts amplification at optimization level 2', () => {
    const braceExpandMax = 16;
    const pattern = Array(8).fill('**/../a/b').join('/');
    let matcher;

    try {
      matcher = new Minimatch(pattern, {
        optimizationLevel: 2,
        braceExpandMax
      });
    } catch (error) {
      expect(error.name).toBe('RangeError');
      expect(error.message).toMatch(/too many patterns/);
      return;
    }

    expect(matcher.globParts.length).toBeLessThanOrEqual(braceExpandMax);
  });

  test('preserves nodemon-style file matching', () => {
    const options = { dot: true };

    expect(minimatch('routes/api/users.js', '**/*.js', options)).toBe(true);
    expect(minimatch('.config/settings.js', '**/*.js', options)).toBe(true);
    expect(minimatch('client/src/App.css', '**/*.js', options)).toBe(false);
  });

});

describe('minimatch GHSA-3924-r96c-gp9w regression', () => {
  test.each(['nodemon', 'glob'])('%s does not cache poisoned options', (parent) => {
    const { minimatch } = createRequire(require.resolve(parent))('minimatch');
    const options = JSON.parse('{"__proto__":{"nocase":true}}');
    const pattern = `${parent}-cache-poisoning-regression.txt`;
    const file = pattern.toUpperCase();

    minimatch(file, pattern, options);

    expect(minimatch(file, pattern)).toBe(false);
    expect(minimatch(file, pattern, { nocase: true })).toBe(true);
  });
});

describe('minimatch GHSA-hqmv-qgp3-jx75 regression', () => {
  test('does not retain large expanded patterns in the shared cache', () => {
    const script = `
      const { createRequire } = require('module');
      const { minimatch } = createRequire(${JSON.stringify(require.resolve('nodemon'))})('minimatch');
      for (let i = 0; i < 4; i++) {
        const pattern = `{1..100000}/unique-${i}`;
        minimatch('no-match', pattern, { optimizationLevel: 2 });
        global.gc();
      }
    `;
    const result = spawnSync(process.execPath, [
      '--max-old-space-size=128',
      '--expose-gc',
      '-e',
      script
    ], { encoding: 'utf8', timeout: 60000 });

    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
  }, 65000);
});
