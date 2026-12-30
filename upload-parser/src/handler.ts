import type { SQSEvent } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { processMessage, type Deps } from './processMessage.ts';
import { createResultStore } from './resultStore.ts';


if(process.env.TABLE_NAME === undefined)
  throw new Error('Environment Variable(s) Missing: TABLE_NAME');

const TABLE_NAME: string = process.env.TABLE_NAME;
const client = DynamoDBDocumentClient.from(new DynamoDBClient());
const store = createResultStore(client, TABLE_NAME);
const deps: Deps = {
  ...store,
  extractText: async () => 'fake text'
};

export async function handler(event: SQSEvent): Promise<void> {
  for(const record of event.Records){
    await processMessage(record.body, deps);
  }
}
