import { model, Types } from 'mongoose';
import { Task, taskSchema } from './Task.schema';

describe('Task schema', () => {
    const TaskModel = model(Task.name, taskSchema);
    const errorsFor = (description?: string) =>
        new TaskModel({
            title: 'Write the outline', description,
            boardId: new Types.ObjectId(), columnId: new Types.ObjectId(),
        }).validateSync()?.errors ?? {};

    // The task form sends an empty string when the description is left blank.
    it.each([undefined, '', 'Short'])('accepts %p as a description', (description) => {
        expect(errorsFor(description)).toEqual({});
    });

    it('still refuses a description over 300 characters', () => {
        expect(errorsFor('a'.repeat(301))).toHaveProperty('description');
    });
});
