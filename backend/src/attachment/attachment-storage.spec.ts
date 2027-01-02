import { promises as fs } from 'fs';
import { text } from 'node:stream/consumers';
import { Readable } from 'stream';
import * as cloudinary from 'src/lib/cloudinary';
import { openAttachmentFile, removeAttachmentFile, saveAttachmentFile } from './attachment-storage';

jest.mock('src/lib/cloudinary');
// A temporary folder, so the tests never touch real uploads.
jest.mock('./attachment.constants', () => {
    const { mkdtempSync } = jest.requireActual<typeof import('fs')>('fs');
    const { tmpdir } = jest.requireActual<typeof import('os')>('os');
    const { join } = jest.requireActual<typeof import('path')>('path');
    return { ATTACHMENTS_DIRECTORY: mkdtempSync(join(tmpdir(), 'focusflow-attachments-')) };
});

const storage = jest.mocked(cloudinary);
const file = { originalname: 'Notes.TXT', buffer: Buffer.from('hello') } as Express.Multer.File;

describe('attachment storage', () => {
    beforeEach(() => jest.resetAllMocks());
    afterAll(async () => {
        const { ATTACHMENTS_DIRECTORY } = await import('./attachment.constants');
        await fs.rm(ATTACHMENTS_DIRECTORY, { recursive: true, force: true });
    });

    it('keeps files on disk when Cloudinary is not set up', async () => {
        storage.usesCloudinary.mockReturnValue(false);

        const name = await saveAttachmentFile(file);
        expect(name).toMatch(/^[\w-]+\.txt$/);
        await expect(text((await openAttachmentFile(name))!)).resolves.toBe('hello');

        await removeAttachmentFile(name);
        await expect(openAttachmentFile(name)).resolves.toBeUndefined();
        await expect(removeAttachmentFile(name)).resolves.toBeUndefined();
    });

    it('keeps files in Cloudinary when it is set up', async () => {
        storage.usesCloudinary.mockReturnValue(true);
        storage.uploadPrivateFile.mockResolvedValue('focusflow/attachments/b');
        storage.downloadPrivateFile.mockResolvedValue(Readable.from(['hello']));

        const name = await saveAttachmentFile(file);
        expect(name).toBe('cloudinary:focusflow/attachments/b');
        await expect(text((await openAttachmentFile(name))!)).resolves.toBe('hello');
        await removeAttachmentFile(name);
        expect(storage.deletePrivateFile).toHaveBeenCalledWith('focusflow/attachments/b');
    });

    it('still opens older files on disk after Cloudinary is set up', async () => {
        storage.usesCloudinary.mockReturnValue(false);
        const name = await saveAttachmentFile(file);
        storage.usesCloudinary.mockReturnValue(true);

        await expect(text((await openAttachmentFile(name))!)).resolves.toBe('hello');
        expect(storage.downloadPrivateFile).not.toHaveBeenCalled();
    });

    it('never leaves the attachments folder', async () => {
        await expect(openAttachmentFile('../../package.json')).resolves.toBeUndefined();
    });
});
