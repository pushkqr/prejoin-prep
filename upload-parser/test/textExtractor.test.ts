import { describe, it, expect, vi } from 'vitest';
import { createTextExtractor } from '../src/textExtractor.ts';
import {
  TextractClient,
  DetectDocumentTextCommand
} from "@aws-sdk/client-textract";
import type { UploadEvent } from '../src/parseUploadEvent.ts';

describe("createTextExtractor", () => {
  const sampleUpload: UploadEvent = {
    bucket: "my-uploads-bucket",
    key: "invoices/receipt.pdf",
    size: 10,
    eTag: "abc",
  }

  it("extracts and joins only LINE blocks with text when given mixed block types", async () => {
    const mockSend = vi.fn().mockResolvedValue({
      Blocks: [
        { BlockType: "PAGE", Id: "page-1" },
        { BlockType: "LINE", Text: "First line" },
        { BlockType: "WORD", Text: "First" },
        { BlockType: "WORD", Text: "line" },
        { BlockType: "LINE" },
        { BlockType: "LINE", Text: "Second line" },
      ],
    });

    const client = { send: mockSend } as unknown as TextractClient;
    const extractor = createTextExtractor(client);

    const result = await extractor.extractText(sampleUpload);

    expect(result).toBe("First line\nSecond line");
  });

  it("sends DetectDocumentTextCommand with the right bucket and key", async () => {
    const mockSend = vi.fn().mockResolvedValue({ Blocks: [] });
    const client = { send: mockSend } as unknown as TextractClient;
    const extractor = createTextExtractor(client);

    await extractor.extractText(sampleUpload);

    expect(mockSend).toHaveBeenCalledTimes(1);
    const sendCommand = mockSend.mock.calls[0]?.[0];
    expect(sendCommand).toBeInstanceOf(DetectDocumentTextCommand);
    expect(sendCommand.input).toEqual({
      Document: {
        S3Object: {
          Bucket: "my-uploads-bucket",
          Name: "invoices/receipt.pdf",
        },
      },
    });
  });

  it("rejects when Textract client.send rejects", async () => {
      const sdkError = new Error("UnsupportedDocumentException");
      const mockSend = vi.fn().mockRejectedValue(sdkError);
      const client = { send: mockSend } as unknown as TextractClient;
      const extractor = createTextExtractor(client);

      await expect(extractor.extractText(sampleUpload)).rejects.toThrow(
        "UnsupportedDocumentException"
      );
    });
});
