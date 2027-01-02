import { v2 as cloudinary } from 'cloudinary';
import { deleteImage, downloadPrivateFile, uploadImage, uploadPrivateFile } from './cloudinary';

jest.mock('cloudinary', () => ({
    v2: {
        config: jest.fn(() => ({ cloud_name: 'demo' })),
        uploader: { upload_stream: jest.fn(), destroy: jest.fn() },
        utils: { private_download_url: jest.fn(() => 'https://api.cloudinary.com/download') },
    },
}));

const uploader = cloudinary.uploader as unknown as { upload_stream: jest.Mock; destroy: jest.Mock };

/** Makes the next upload finish with the given error or result. */
const finishUpload = (error: unknown, result?: unknown) =>
    uploader.upload_stream.mockImplementation((_options, done) => ({ end: () => done(error, result) }));

describe('cloudinary', () => {
    beforeEach(() => {
        uploader.upload_stream.mockReset();
        uploader.destroy.mockReset();
    });
    afterEach(() => jest.restoreAllMocks());

    it('uploads images as public files in their own folder', async () => {
        finishUpload(undefined, { secure_url: 'https://res.cloudinary.com/demo/image/upload/v1/focusflow/avatars/a.png' });

        await expect(uploadImage(Buffer.from('x'), 'avatars')).resolves.toContain('/focusflow/avatars/');
        expect(uploader.upload_stream.mock.calls[0][0]).toMatchObject({
            resource_type: 'image', type: 'upload', public_id: expect.stringMatching(/^focusflow\/avatars\/[\w-]+$/),
        });
    });

    it('uploads attachments as private files', async () => {
        finishUpload(undefined, { public_id: 'focusflow/attachments/b' });

        await expect(uploadPrivateFile(Buffer.from('x'))).resolves.toBe('focusflow/attachments/b');
        expect(uploader.upload_stream.mock.calls[0][0]).toMatchObject({ resource_type: 'raw', type: 'private' });
    });

    it('reports a failed upload', async () => {
        finishUpload({ message: 'Invalid Signature' });
        await expect(uploadPrivateFile(Buffer.from('x'))).rejects.toThrow('Invalid Signature');
    });

    it('deletes only images it uploaded to this account', async () => {
        await deleteImage('https://res.cloudinary.com/demo/image/upload/v1/focusflow/avatars/a-1.png');
        expect(uploader.destroy).toHaveBeenCalledWith('focusflow/avatars/a-1', expect.objectContaining({ resource_type: 'image' }));

        uploader.destroy.mockClear();
        await deleteImage('https://avatars.githubusercontent.com/u/1');
        await deleteImage('https://res.cloudinary.com/demo/image/upload/v1/other-app/avatars/a.png');
        await deleteImage('https://res.cloudinary.com/someone-else/image/upload/v1/focusflow/avatars/a.png');
        expect(uploader.destroy).not.toHaveBeenCalled();
    });

    it('treats a missing file as gone and any other failure as an error', async () => {
        const fetchMock = jest.spyOn(global, 'fetch');
        fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }));
        await expect(downloadPrivateFile('focusflow/attachments/b')).resolves.toBeUndefined();

        fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }));
        await expect(downloadPrivateFile('focusflow/attachments/b')).rejects.toThrow('401');
    });
});
