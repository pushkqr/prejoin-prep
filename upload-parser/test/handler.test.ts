import { it, expect, vi } from 'vitest';
import type { SQSEvent } from 'aws-lambda';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { TextractClient, DetectDocumentTextCommand } from '@aws-sdk/client-textract';

vi.stubEnv('TABLE_NAME', 'test-table');
vi.stubEnv('AWS_REGION', 'ap-south-1');
const { handler } = await import('../src/handler.ts');
const ddb = mockClient(DynamoDBDocumentClient);
const txtrt = mockClient(TextractClient);

const body = JSON.stringify({
  Records: [{
    eventSource: 'aws:s3',
    eventName: 'ObjectCreated:Put',
    s3: { bucket: { name: 'uploads' }, object: { key: 'form1.png', size: 11, eTag: 'abc' } },
  }],
});

it('saves the result to the table named in TABLE_NAME', async () => {
  ddb.on(GetCommand).resolves({});
  txtrt.on(DetectDocumentTextCommand).resolves({
    Blocks: [
      { BlockType: "PAGE", Id: "page-1" },
      { BlockType: "LINE", Text: "First line" },
      { BlockType: "WORD", Text: "First" },
      { BlockType: "WORD", Text: "line" },
      { BlockType: "LINE" },
      { BlockType: "LINE", Text: "Second line" },
    ],
  });
  await handler({ Records: [{ body }] } as unknown as SQSEvent);
  expect(ddb.commandCalls(PutCommand)[0]?.args[0].input).toMatchObject({ TableName: 'test-table', Item: { text : "First line\nSecond line"} });

});
