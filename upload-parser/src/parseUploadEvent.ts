export type UploadEvent = {
  bucket: string;
  key: string;
  size: number;
  eTag: string;
};

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function parseUploadEvent(input: unknown): Result<UploadEvent, string> {
  if (!isRecord(input)) {
    return { ok: false, error: 'Broken or invalid input object' };
  }

  // accept only singular events since dealing with patient forms necessitates that we handle it atomically.
  const records = input.Records;
  if (!Array.isArray(records) || records.length === 0 || records.length > 1) {
    return { ok: false, error: 'Records must be non-empty/singular' };
  }

  const obj: unknown = records[0];
  if (!isRecord(obj)) {
    return { ok: false, error: 'Invalid record entry' };
  }

  if (obj.eventSource !== 'aws:s3') {
    return { ok: false, error: 'Event source must be aws:s3' };
  }

  if (typeof obj.eventName !== 'string' || !obj.eventName.includes('ObjectCreated:')) {
    return { ok: false, error: 'Event must be ObjectCreated in S3' };
  }

  if (!isRecord(obj.s3) || !isRecord(obj.s3.bucket) || !isRecord(obj.s3.object)) {
    return { ok: false, error: "Missing or invalid 's3' structure" };
  }

  const bucketName = obj.s3.bucket.name;
  const objectKey = obj.s3.object.key;
  const size = obj.s3.object.size;
  const eTag = obj.s3.object.eTag;

  if (!isNonEmptyString(bucketName) || !isNonEmptyString(objectKey)) {
    return { ok: false, error: 'Bucket name and object key must be non-empty strings' };
  }

  // reject non real-life file sizes and 0-byte files which are technically valid but broken scans.
  if (typeof size !== 'number' || !Number.isInteger(size) || size <= 0) {
    return { ok: false, error: 'Invalid size' };
  }

  if(typeof eTag !== 'string' || !isNonEmptyString(eTag)){
    return {ok: false, error: 'eTag must be non-empty'};
  }

  try {
    const decodedKey = decodeURIComponent(objectKey.replaceAll('+', ' '));
    return {
      ok: true,
      value: { bucket: bucketName, key: decodedKey, size, eTag },
    };
  } catch {
    return { ok: false, error: 'Invalid or malformed object key' };
  }
}
