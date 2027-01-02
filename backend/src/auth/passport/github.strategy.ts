import { Profile, Strategy } from "passport-github2";
import { PassportStrategy } from "@nestjs/passport";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class GithubStrategy extends PassportStrategy(Strategy) {
    constructor(
        configService: ConfigService,
    ) {
        super({
            // GitHub sign-in is optional, but the strategy refuses to start without an id.
            clientID: configService.get<string>('GITHUB_CLIENT_ID') || 'not-configured',
            clientSecret: configService.get<string>('GITHUB_CLIENT_SECRET') || '',
            callbackURL: configService.get<string>('GITHUB_CALLBACK_URL') || '',
            // Only the profile and email are used, so never ask for access to repositories.
            scope: ['read:user', 'user:email']
        })
    }

    async validate(
        accessToken: string, refreshToken: string, 
        profile: Profile, done: any 
    ) {
        done(null, profile)
    }
} 