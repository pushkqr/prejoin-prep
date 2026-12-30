import { describe, it, expect } from "vitest";
import { parseUploadEvent, type Result, type UploadEvent } from "../src/parseUploadEvent.js";

function makeEvent() {
  return {
    Records: [
      {
        eventSource: "aws:s3",
        eventName: "ObjectCreated:Put",
        s3: {
          bucket: { name: "lab-uploads" },
          object: { key: "forms/patient+form%2301.png", size: 48213, eTag: 'qwerty123'},
        },
      },
    ],
  };
}

function expectError(result: Result<UploadEvent, string>, fragment: string) {
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error).toContain(fragment);
}

describe("parseUploadEvent", () => {
  it("parses a valid S3 event and decodes the key", () => {
    expect(parseUploadEvent(makeEvent())).toEqual({
      ok: true,
      value: { bucket: "lab-uploads", key: "forms/patient form#01.png", size: 48213, eTag: 'qwerty123' },
    });
  });

  it("rejects null input event", () => {
    expectError(parseUploadEvent(null), "Broken or invalid input object");
  });

  it("rejects string input", () => {
    expectError(parseUploadEvent("Invalid Records"), "Broken or invalid input object");
  });

  it("rejects array input", () => {
    expectError(parseUploadEvent(["invalid"]), "Broken or invalid input object");
  });

  it("rejects object with missing Records field", () => {
    expectError(parseUploadEvent({}), "Records must be non-empty/singular");
  });

  it("rejects object with empty Records field", () => {
    expectError(parseUploadEvent({ Records: [] }), "Records must be non-empty/singular");
  });

  it("rejects multi-record input", () => {
    const record = makeEvent().Records[0]!;
    expectError(
      parseUploadEvent({ Records: [record, record] }),
      "Records must be non-empty/singular"
    );
  });

  it("rejects non-object record entry", () => {
    expectError(parseUploadEvent({ Records: ["not-an-object"] }), "Invalid record entry");
  });

  it("rejects invalid event source record", () => {
    const event = makeEvent();
    event.Records[0]!.eventSource = "aws:rds";
    expectError(parseUploadEvent(event), "Event source must be aws:s3");
  });

  it("rejects invalid event name", () => {
    const event = makeEvent();
    event.Records[0]!.eventName = "ObjectRemoved:Delete";
    expectError(parseUploadEvent(event), "Event must be ObjectCreated in S3");
  });

  it("rejects missing s3 object in record", () => {
    const event = makeEvent();
    const { s3, ...missing } = event.Records[0]!;
    expectError(
      parseUploadEvent({ ...event, Records: [missing] }),
      "Missing or invalid 's3' structure"
    );
  });

  it("rejects missing bucket object in record", () => {
    const event = makeEvent();
    const record = event.Records[0]!;
    const { bucket, ...s3WithoutBucket } = record.s3;

    const malformedEvent = {
      ...event,
      Records: [{ ...record, s3: s3WithoutBucket }],
    };

    expectError(parseUploadEvent(malformedEvent), "Missing or invalid 's3' structure");
  });

  it("rejects missing eTag", () => {
    const malformedEvent ={
      Records: [
        {
          eventSource: "aws:s3",
          eventName: "ObjectCreated:Put",
          s3: {
            bucket: { name: "lab-uploads" },
            object: { key: "forms/patient+form%2301.png", size: 48213},
          },
        },
      ],
    };

    expectError(parseUploadEvent(malformedEvent), "eTag must be non-empty");
  });

  it("rejects empty key in record", () => {
    const event = makeEvent();
    event.Records[0]!.s3.object.key = "";
    expectError(
      parseUploadEvent(event),
      "Bucket name and object key must be non-empty strings"
    );
  });

  it("rejects whitespace-only key in record", () => {
    const event = makeEvent();
    event.Records[0]!.s3.object.key = "       ";
    expectError(
      parseUploadEvent(event),
      "Bucket name and object key must be non-empty strings"
    );
  });

  it("rejects empty bucket name in record", () => {
    const event = makeEvent();
    event.Records[0]!.s3.bucket.name = "  ";
    expectError(
      parseUploadEvent(event),
      "Bucket name and object key must be non-empty strings"
    );
  });

  it.each(["100", 0, -1, 1.5, NaN, Infinity, null, undefined])(
    "rejects invalid size: %s",
    (badSize) => {
      const event = makeEvent();
      const record = event.Records[0]!;

      const invalidSizeEvent = {
        ...event,
        Records: [
          {
            ...record,
            s3: {
              ...record.s3,
              object: { ...record.s3.object, size: badSize },
            },
          },
        ],
      };

      expectError(parseUploadEvent(invalidSizeEvent), "Invalid size");
    }
  );

  it("rejects malformed key in record", () => {
    const event = makeEvent();
    event.Records[0]!.s3.object.key = "bad%E0%A4%A";
    expectError(parseUploadEvent(event), "Invalid or malformed object key");
  });

});
