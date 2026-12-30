import { it, expect, vi } from 'vitest';
import type { SQSEvent } from 'aws-lambda';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';

vi.stubEnv('TABLE_NAME', 'test-table');
vi.stubEnv('AWS_REGION', 'ap-south-1');
const { handler } = await import('../src/handler.ts');
const ddb = mockClient(DynamoDBDocumentClient);

const body = JSON.stringify({
  Records: [{
    eventSource: 'aws:s3',
    eventName: 'ObjectCreated:Put',
    s3: { bucket: { name: 'uploads' }, object: { key: 'form1.png', size: 11, eTag: 'abc' } },
  }],
});

it('saves the result to the table named in TABLE_NAME', async () => {
  ddb.on(GetCommand).resolves({});
  await handler({ Records: [{ body }] } as unknown as SQSEvent);
  expect(ddb.commandCalls(PutCommand)[0]?.args[0].input).toMatchObject({ TableName: 'test-table' });
});
