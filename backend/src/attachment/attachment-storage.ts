import { randomUUID } from 'crypto';
import { createReadStream, promises as fs } from 'fs';
import * as path from 'path';
import { Readable } from 'stream';
import { deletePrivateFile, downloadPrivateFile, uploadPrivateFile, usesCloudinary } from 'src/lib/cloudinary';
import { ATTACHMENTS_DIRECTORY } from './attachment.constants';

// Marks files kept in Cloudinary. Names without it are files on the server's disk.
const CLOUDINARY_PREFIX = 'cloudinary:';

/** Saves an attachment and resolves with the name to keep in the database. */
export async function saveAttachmentFile(file: Express.Multer.File): Promise<string> {
    if (usesCloudinary()) return `${CLOUDINARY_PREFIX}${await uploadPrivateFile(file.buffer)}`;

    const storedFilename = `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`;
    await fs.mkdir(ATTACHMENTS_DIRECTORY, { recursive: true });
    await fs.writeFile(path.join(ATTACHMENTS_DIRECTORY, storedFilename), file.buffer, { flag: 'wx' });
    return storedFilename;
}

/** Resolves with the file, or undefined when it no longer exists. */
export async function openAttachmentFile(storedFilename: string): Promise<Readable | undefined> {
    if (storedFilename.startsWith(CLOUDINARY_PREFIX)) return downloadPrivateFile(storedFilename.slice(CLOUDINARY_PREFIX.length));

    const filePath = diskPath(storedFilename);
    if (!filePath) return undefined;
    try {
        await fs.access(filePath);
    } catch {
        return undefined;
    }
    return createReadStream(filePath);
}

/** Deletes the file. One that is already gone is not an error. */
export async function removeAttachmentFile(storedFilename: string) {
    if (storedFilename.startsWith(CLOUDINARY_PREFIX)) return deletePrivateFile(storedFilename.slice(CLOUDINARY_PREFIX.length));

    const filePath = diskPath(storedFilename);
    if (!filePath) return;
    await fs.unlink(filePath).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT') throw error;
    });
}

function diskPath(storedFilename: string) {
    const filePath = path.resolve(ATTACHMENTS_DIRECTORY, storedFilename);
    return filePath.startsWith(`${ATTACHMENTS_DIRECTORY}${path.sep}`) ? filePath : undefined;
}
