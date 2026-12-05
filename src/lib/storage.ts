import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "./env";
import { decryptBytes, encryptBytes, randomToken } from "./crypto";
import { sql } from "./db";

// Uploaded chart documents. In production use S3 with SSE-KMS, bucket versioning,
// public access blocked, and the bucket covered by your AWS BAA.

export interface Storage {
  put(practiceId: string, data: Buffer, ext: string): Promise<string>;
  get(key: string): Promise<Buffer>;
}

class LocalStorage implements Storage {
  constructor(private dir: string) {}
  async put(practiceId: string, data: Buffer, ext: string) {
    const key = `${practiceId}/${randomToken(16)}${ext}`;
    const full = path.join(this.dir, key);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, data, { mode: 0o600 });
    return key;
  }
  async get(key: string) {
    const full = path.resolve(this.dir, key);
    if (!full.startsWith(path.resolve(this.dir))) throw new Error("Invalid storage key");
    return readFile(full);
  }
}

class S3Storage implements Storage {
  private async client() {
    const s3 = await import("@aws-sdk/client-s3");
    return { s3, client: new s3.S3Client({ region: env().S3_REGION }) };
  }
  async put(practiceId: string, data: Buffer, ext: string) {
    const key = `${practiceId}/${randomToken(16)}${ext}`;
    const { s3, client } = await this.client();
    await client.send(new s3.PutObjectCommand({
      Bucket: env().S3_BUCKET, Key: key, Body: data, ServerSideEncryption: "aws:kms",
    }));
    return key;
  }
  async get(key: string) {
    const { s3, client } = await this.client();
    const out = await client.send(new s3.GetObjectCommand({ Bucket: env().S3_BUCKET, Key: key }));
    return Buffer.from(await out.Body!.transformToByteArray());
  }
}

/** Encrypted in Postgres (Neon). Used on Vercel, which has no persistent disk. */
class DbStorage implements Storage {
  async put(practiceId: string, data: Buffer, ext: string) {
    const key = `db:${practiceId}/${randomToken(16)}${ext}`;
    const { iv, tag, data: ct } = encryptBytes(data);
    await sql`insert into document_blobs (key, practice_id, iv, tag, data) values (${key}, ${practiceId}, ${iv}, ${tag}, ${ct})`;
    return key;
  }
  async get(key: string) {
    const [row] = await sql<{ iv: Buffer; tag: Buffer; data: Buffer }[]>`select iv, tag, data from document_blobs where key = ${key}`;
    if (!row) throw new Error("Document not found");
    return decryptBytes(row);
  }
}

let instance: Storage | undefined;
export function storage(): Storage {
  const driver = env().STORAGE_DRIVER;
  instance ??= driver === "s3" ? new S3Storage() : driver === "db" ? new DbStorage() : new LocalStorage(env().STORAGE_LOCAL_DIR);
  return instance;
}
