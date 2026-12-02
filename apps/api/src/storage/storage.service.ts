import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { CreateBucketCommand, GetObjectCommand, HeadBucketCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';
import { ENV, type Env } from '../config/env';

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const mk = (endpoint: string, env: Env) =>
  new S3Client({ endpoint, region: env.S3_REGION, forcePathStyle: true, credentials: { accessKeyId: env.S3_ACCESS_KEY, secretAccessKey: env.S3_SECRET_KEY } });

/** S3-compatible storage (Cloudflare R2 in prod, a local S3 container in dev). Clients upload directly via presigned URLs. */
@Injectable()
export class StorageService implements OnModuleInit {
  private log = new Logger(StorageService.name);
  private internal: S3Client;
  private external: S3Client;
  constructor(@Inject(ENV) private env: Env) {
    this.internal = mk(env.S3_ENDPOINT, env);
    this.external = mk(env.S3_PUBLIC_ENDPOINT ?? env.S3_ENDPOINT, env);
  }

  async onModuleInit() {
    if (this.env.S3_CREATE_BUCKET !== 'true') return;
    try {
      await this.internal.send(new HeadBucketCommand({ Bucket: this.env.S3_BUCKET }));
    } catch {
      await this.internal.send(new CreateBucketCommand({ Bucket: this.env.S3_BUCKET })).catch((e) => this.log.warn(`Could not create bucket: ${e.message}`));
    }
  }

  /** Key is server-chosen so a client can never overwrite another user's object. */
  async presignUpload(userId: string, contentType: string) {
    const key = `posts/${userId}/${randomUUID()}.${EXT[contentType]}`;
    const uploadUrl = await getSignedUrl(this.external, new PutObjectCommand({ Bucket: this.env.S3_BUCKET, Key: key, ContentType: contentType }), {
      expiresIn: 300,
    });
    return { key, uploadUrl };
  }

  /** Short-lived read URL, so the bucket never needs to be public. */
  signedGet(key: string | null) {
    return key ? getSignedUrl(this.external, new GetObjectCommand({ Bucket: this.env.S3_BUCKET, Key: key }), { expiresIn: 3600 }) : Promise.resolve(null);
  }
}
