import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { plainToInstance } from 'class-transformer';
import { Model, Types } from 'mongoose';
import { UserJwt } from 'src/lib/Decorators/UserJwt';
import { Attachment, AttachmentDocument } from 'src/schema/Attachment.schema';
import { openAttachmentFile, removeAttachmentFile, saveAttachmentFile } from './attachment-storage';
import { AttachmentDto } from './dto/response.dto';
import { AuditLogService } from 'src/audit-log/audit-log.service';

@Injectable()
export class AttachmentService {
    constructor(
        @InjectModel(Attachment.name) private readonly attachmentModel: Model<AttachmentDocument>,
        private readonly auditLogService: AuditLogService,
    ) {}

    async getAttachmentsByTask(taskId: Types.ObjectId) {
        const attachments = await this.attachmentModel
            .find({ taskId: taskId.toString() })
            .populate('authorId', '_id username displayName')
            .sort({ createdAt: 1 });

        return plainToInstance(AttachmentDto, attachments, {
            excludeExtraneousValues: true,
            enableImplicitConversion: true,
        });
    }

    async createAttachment(
        taskId: Types.ObjectId,
        projectId: Types.ObjectId,
        file: Express.Multer.File,
        user: UserJwt,
    ) {
        const storedFilename = await saveAttachmentFile(file);
        const attachment = await this.attachmentModel.create({
            taskId: taskId.toString(),
            projectId,
            authorId: new Types.ObjectId(user.id),
            originalName: file.originalname,
            storedFilename,
            mimeType: file.mimetype,
            size: file.size,
        });

        await attachment.populate('authorId', '_id username displayName');
        await this.auditLogService.record({
            projectId,
            actorId: user.id,
            action: 'attachment.uploaded',
            entityType: 'attachment',
            entityId: attachment._id,
            taskId,
            summary: `Uploaded ${attachment.originalName}`,
        });
        return plainToInstance(AttachmentDto, attachment, {
            excludeExtraneousValues: true,
            enableImplicitConversion: true,
        });
    }

    async getAttachmentFile(attachmentId: Types.ObjectId) {
        const attachment = await this.attachmentModel.findById(attachmentId);

        if (!attachment) {
            throw new NotFoundException('Attachment not found');
        }

        const stream = await openAttachmentFile(attachment.storedFilename);
        if (!stream) {
            throw new NotFoundException('Attachment file not found');
        }

        return { attachment, stream };
    }

    async deleteAttachment(attachmentId: Types.ObjectId, user: UserJwt, projectId: Types.ObjectId) {
        const attachment = await this.attachmentModel.findById(attachmentId);

        if (!attachment) {
            throw new NotFoundException('Attachment not found');
        }

        await removeAttachmentFile(attachment.storedFilename);
        await attachment.deleteOne();

        await this.auditLogService.record({
            projectId,
            actorId: user.id,
            action: 'attachment.deleted',
            entityType: 'attachment',
            entityId: attachment._id,
            taskId: attachment.taskId,
            summary: `Deleted ${attachment.originalName}`,
        });

        return { message: 'Attachment deleted successfully' };
    }
}
