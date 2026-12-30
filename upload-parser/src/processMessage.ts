import { parseUploadEvent, type UploadEvent } from "./parseUploadEvent.ts";

export type Deps = {
  extractText: (upload: UploadEvent) => Promise<string>;
  saveResult: (upload: UploadEvent, text: string) => Promise<void>;
  alreadyProcessed: (upload: UploadEvent) => Promise<boolean>;
}

export async function processMessage(body: string, deps: Deps): Promise<void>{
  const parsed: unknown = JSON.parse(body);

  if (typeof parsed === 'object' && parsed !== null && 'Event' in parsed && parsed['Event'] === 's3:TestEvent') {
    console.log("AWS Test Event Encountered")
    return;
  }

  const out = parseUploadEvent(parsed);

  if (out['ok'] == false) {
    throw new Error(out.error);
  }

  if(await deps.alreadyProcessed(out['value'])){
    console.log("Event is already processed");
    return;
  }

  const extractedText = await deps.extractText(out.value);
  await deps.saveResult(out.value, extractedText);
  return;
}
