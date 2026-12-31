import type { SQSEvent } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { TextractClient } from '@aws-sdk/client-textract';
import { processMessage, type Deps } from './processMessage.ts';
import { createResultStore } from './resultStore.ts';
import { createTextExtractor } from './textExtractor.ts';

if(process.env.TABLE_NAME === undefined)
  throw new Error('Environment Variable(s) Missing: TABLE_NAME');

if (process.env.AWS_REGION === undefined)
  throw new Error('Environment Variable(s) Missing: AWS_REGION');


const TABLE_NAME: string = process.env.TABLE_NAME;
const dbClient = DynamoDBDocumentClient.from(new DynamoDBClient());
const store = createResultStore(dbClient, TABLE_NAME);
const textractClient = new TextractClient({ region: process.env.AWS_REGION });
const extractor = createTextExtractor(textractClient);
const deps: Deps = {
  ...store,
  ...extractor
};

export async function handler(event: SQSEvent): Promise<void> {
  for(const record of event.Records){
    await processMessage(record.body, deps);
  }
}
