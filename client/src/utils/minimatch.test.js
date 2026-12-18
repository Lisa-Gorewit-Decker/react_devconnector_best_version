import { createRequire } from 'module';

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
