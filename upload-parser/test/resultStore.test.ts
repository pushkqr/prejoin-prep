import { describe, it, expect, beforeEach } from 'vitest';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { createResultStore } from '../src/resultStore.ts';


const client = DynamoDBDocumentClient.from(new DynamoDBClient({region: 'ap-south-1'}));
const ddb = mockClient(client);
const store = createResultStore(client, 'results');
const upload = { bucket: 'uploads', key: 'form1.png', size: 11, eTag: 'abc' };

beforeEach(() => ddb.reset());

describe('resultStore', () => {
  it('reports an upload that has a saved result', async () => {
    ddb.on(GetCommand).resolves({Item: {id: 'uploads/form1.png#abc'}});
    expect(await store.alreadyProcessed(upload)).toBe(true);
  });

  it('no saved result', async () => {
    ddb.on(GetCommand).resolves({});
    expect(await store.alreadyProcessed(upload)).toBe(false);
  });

  it('saving', async () => {
    await store.saveResult(upload, 'some text');
    expect(ddb.commandCalls(PutCommand)[0]?.args[0].input).toMatchObject({ Item: {id: 'uploads/form1.png#abc', text: 'some text'} });
  });
});
