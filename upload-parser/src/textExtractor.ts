import {
  TextractClient,
  DetectDocumentTextCommand,
} from "@aws-sdk/client-textract";
import { type UploadEvent } from './parseUploadEvent.ts';

export function createTextExtractor(client: TextractClient) {
  return {
    async extractText(upload: UploadEvent): Promise<string> {
      const command = new DetectDocumentTextCommand({
        Document: {
          S3Object: {
            Bucket: upload.bucket,
            Name: upload.key
          }
        }
      });

      const response = await client.send(command);

      const lines: string[] = [];

      for (const block of response.Blocks ?? []) {
        if (block.BlockType === "LINE" && block.Text) {
          lines.push(block.Text);
        }
      }
      return lines.join("\n");
    }
  };
}
