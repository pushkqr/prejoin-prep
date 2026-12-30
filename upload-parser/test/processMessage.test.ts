import { describe, it, expect, vi } from 'vitest';
import { processMessage } from '../src/processMessage.ts';


function makeDeps() {
  return {
    extractText: vi.fn(async () => 'some text'),
    saveResult: vi.fn(async () => {}),
    alreadyProcessed: vi.fn(async (): Promise<boolean> => false),
  };
}

const validBody = JSON.stringify({
  Records: [{
    eventSource: 'aws:s3',
    eventName: 'ObjectCreated:Put',
    s3: { bucket: { name: 'uploads' }, object: { key: 'form1.png', size: 11, eTag : 'qwerty123' }},
  }],
});

describe('processMessage', () => {
  it('extracts and saves a valid upload', async () => {
    const deps = makeDeps();
    await processMessage(validBody, deps);
    expect(deps.saveResult).toHaveBeenCalledWith(
      { bucket: 'uploads', key: 'form1.png', size: 11, eTag: 'qwerty123' },
      'some text',
    );
  });

  it('event finished but nothing is extracted/saved', async () => {
    const deps = makeDeps();
    await processMessage(JSON.stringify({ Service: 'Amazon S3', Event: 's3:TestEvent' }), deps);
    expect(deps.extractText).not.toHaveBeenCalled();
    expect(deps.saveResult).not.toHaveBeenCalled();
  });

  it('valid JSON with no Records throws', async () => {
    const deps = makeDeps();
    await expect(processMessage('{}', deps)).rejects.toThrow('Records must be non-empty/singular');
  });

  it('invalid JSON throws', async () => {
    const deps = makeDeps();
    await expect(processMessage('not json', deps)).rejects.toThrow();
  });

  it("valid JSON that isn't a proper upload throws", async () => {
    const deps = makeDeps();
    const obj = JSON.stringify({
      Records: [{
        eventSource: 'aws:s3',
        eventName: 'ObjectCreated:Put',
        s3: { bucket: { name: 'uploads' }, object: { key: 'form1.png', size: -1 },
        },
      }]
    })

    await expect(processMessage(obj, deps)).rejects.toThrow('Invalid size');
  });

  it('extraction fails so nothing is saved', async () => {
    const deps = makeDeps();
    deps.extractText.mockRejectedValue(new Error('Textract is down.'));
    await expect(processMessage(validBody, deps)).rejects.toThrow();
    expect(deps.saveResult).not.toHaveBeenCalled();
  });

  it("upload that's already processed isn't extracted or saved again", async () => {
    const deps = makeDeps();
    deps.alreadyProcessed.mockResolvedValue(true);
    await processMessage(validBody, deps);
    expect(deps.extractText).not.toHaveBeenCalled();
    expect(deps.saveResult).not.toHaveBeenCalled();
  });

})
