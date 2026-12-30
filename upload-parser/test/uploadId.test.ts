import { describe, it, expect } from 'vitest';
import { uploadId } from '../src/uploadId.ts';

const upload = { bucket: 'uploads', key: 'form1.png', size: 11, eTag: 'abc' };

describe('uploadId', () => {
  it('same upload twice gives the same id', async () => {
    const id1 = uploadId(upload);
    const id2 = uploadId(upload);
    expect(id1).toEqual(id2);
  });

  it('same name with a different eTag gives a different id', async () => {
    const id1 = uploadId(upload);
    const id2 = uploadId({ bucket: 'uploads', key: 'form1.png', size: 11, eTag: 'xyz' });
    expect(id1).not.toEqual(id2);
  });
})
