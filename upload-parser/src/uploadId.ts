import { type UploadEvent } from './parseUploadEvent.ts';

export function uploadId(upload: UploadEvent): string {
  return `${upload.bucket}/${upload.key}#${upload.eTag}`;
}
