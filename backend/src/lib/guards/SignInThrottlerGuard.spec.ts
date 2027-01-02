import { Controller, Post, UseGuards } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { Throttle, ThrottlerModule } from '@nestjs/throttler';
import { EMAIL_LIMIT, SIGN_IN_LIMIT, SignInThrottlerGuard } from './SignInThrottlerGuard';

@UseGuards(SignInThrottlerGuard)
@Controller()
class RoutesController {
    @Post('login')
    login() { return {}; }

    @Throttle({ default: EMAIL_LIMIT })
    @Post('email')
    email() { return {}; }
}

describe('SignInThrottlerGuard', () => {
    let app: NestExpressApplication;
    let origin: string;

    const post = async (path: string, visitor: string) =>
        (await fetch(`${origin}/${path}`, { method: 'POST', headers: { 'x-forwarded-for': visitor } })).status;

    beforeAll(async () => {
        const module = await Test.createTestingModule({
            imports: [ThrottlerModule.forRoot([SIGN_IN_LIMIT])],
            controllers: [RoutesController],
        }).compile();
        app = module.createNestApplication<NestExpressApplication>();
        app.set('trust proxy', 1);
        await app.listen(0, '127.0.0.1');
        origin = await app.getUrl();
    });

    afterAll(() => app.close());

    it('stops a visitor after the limit, whatever port they connect from', async () => {
        for (let port = 1; port <= SIGN_IN_LIMIT.limit; port++) expect(await post('login', `203.0.113.7:${port}`)).toBe(201);
        expect(await post('login', '203.0.113.7:999')).toBe(429);
    });

    it('cannot be dodged by sending a made-up address first', async () => {
        expect(await post('login', '198.51.100.1, 203.0.113.7:1000')).toBe(429);
    });

    it('does not affect other visitors or routes', async () => {
        expect(await post('login', '203.0.113.8:1')).toBe(201);
        expect(await post('email', '203.0.113.7:1')).toBe(201);
    });

    it('is stricter on routes that send an email', async () => {
        for (let sent = 0; sent < EMAIL_LIMIT.limit; sent++) expect(await post('email', '203.0.113.9:1')).toBe(201);
        expect(await post('email', '203.0.113.9:2')).toBe(429);
    });
});
