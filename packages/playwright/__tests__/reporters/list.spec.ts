import { describe, expect, it, vi } from 'vitest';

import ListReporter from '../../src/reporters/list.js';

describe('ListReporter', () => {
  describe('onError', () => {
    it('writes the error message to stderr', () => {
      const write = vi
        .spyOn(process.stderr, 'write')
        .mockImplementation(() => true);

      new ListReporter().onError({ message: 'Boom' });

      expect(write).toHaveBeenCalledWith('Boom\n');
      write.mockRestore();
    });
  });
});
