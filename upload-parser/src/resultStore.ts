import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { type UploadEvent } from './parseUploadEvent.ts';
import { uploadId } from './uploadId.ts';

export function createResultStore(client: DynamoDBDocumentClient, tableName: string) {
  return {
    async alreadyProcessed (upload: UploadEvent): Promise<boolean>{
      const id = uploadId(upload);
      const out = await client.send(new GetCommand({ TableName: tableName, Key: {id: id}}));

      return out.Item !== undefined;

    },
    async saveResult (upload: UploadEvent, text: string): Promise<void> {
      const id = uploadId(upload);
      await client.send(new PutCommand({ TableName: tableName, Item: {id: id, ...upload, text: text, processedAt: new Date().toISOString()} }));
    }
  };
}
