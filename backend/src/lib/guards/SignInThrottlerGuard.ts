import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/** Default limit per visitor and route: enough for typos, too slow for guessing passwords. */
export const SIGN_IN_LIMIT = { ttl: 60_000, limit: 10 };

/** For routes that send an email. */
export const EMAIL_LIMIT = { ttl: 10 * 60_000, limit: 5 };

/** Limits how often one visitor can call the sign-in, sign-up and email routes. */
@Injectable()
export class SignInThrottlerGuard extends ThrottlerGuard {
    protected errorMessage = 'Too many tries. Wait a few minutes and try again.';

    /** Azure passes the visitor as "ip:port". The port changes on every connection, so leave it out. */
    protected async getTracker(req: Record<string, any>): Promise<string> {
        return String(req.ip).replace(/^(\d+\.\d+\.\d+\.\d+):\d+$/, '$1').replace(/^\[(.+)\]:\d+$/, '$1');
    }
}
