import { v2 as cloudinary } from 'cloudinary';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';

// Files go to Cloudinary when CLOUDINARY_URL is set, and to the server's disk when it isn't.
// Images are public, so an <img> tag can load them. Attachments are private: only this API can fetch them.

const ROOT_FOLDER = 'focusflow';
const OWN_IMAGE = new RegExp(`/image/upload/(?:v\\d+/)?(${ROOT_FOLDER}/[\\w-]+/[\\w-]+)\\.\\w+$`);

export const usesCloudinary = () => Boolean(process.env.CLOUDINARY_URL);

/** Uploads a public image and resolves with its address. */
export async function uploadImage(buffer: Buffer, folder: 'avatars' | 'note-images'): Promise<string> {
    return (await upload(buffer, { resource_type: 'image', type: 'upload', public_id: `${ROOT_FOLDER}/${folder}/${randomUUID()}` })).secure_url;
}

/** Deletes an image uploaded by uploadImage. Any other address is ignored. */
export async function deleteImage(url: string) {
    const publicId = OWN_IMAGE.exec(url)?.[1];
    if (!publicId || !url.startsWith(`https://res.cloudinary.com/${client().config().cloud_name}/`)) return;
    await client().uploader.destroy(publicId, { resource_type: 'image', type: 'upload', invalidate: true });
}

/** Uploads a private file and resolves with the id needed to read or delete it. */
export async function uploadPrivateFile(buffer: Buffer): Promise<string> {
    return (await upload(buffer, { resource_type: 'raw', type: 'private', public_id: `${ROOT_FOLDER}/attachments/${randomUUID()}` })).public_id;
}

/** Resolves with the file, or undefined when it no longer exists. */
export async function downloadPrivateFile(publicId: string): Promise<Readable | undefined> {
    const url = client().utils.private_download_url(publicId, '', {
        resource_type: 'raw',
        type: 'private',
        expires_at: Math.floor(Date.now() / 1000) + 60,
    });
    const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (response.status === 404) return undefined;
    if (!response.ok || !response.body) throw new Error(`Cloudinary download failed with ${response.status}`);
    return Readable.fromWeb(response.body as Parameters<typeof Readable.fromWeb>[0]);
}

export async function deletePrivateFile(publicId: string) {
    await client().uploader.destroy(publicId, { resource_type: 'raw', type: 'private' });
}

function client() {
    // Reads CLOUDINARY_URL again, because .env is loaded after this file is imported.
    if (!cloudinary.config().cloud_name) cloudinary.config(true);
    return cloudinary;
}

function upload(buffer: Buffer, options: { resource_type: 'image' | 'raw'; type: 'upload' | 'private'; public_id: string }) {
    return new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
        client()
            .uploader.upload_stream({ ...options, timeout: 30_000 }, (error, result) => {
                if (result) resolve(result);
                else reject(new Error(`Cloudinary upload failed: ${error?.message ?? 'no response'}`));
            })
            .end(buffer);
    });
}
