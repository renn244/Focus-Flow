import { forwardRef, Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProjectsModule } from 'src/projects/projects.module';
import { TeamMember, teamMemberSchema } from 'src/schema/TeamMember.schema';
import { UserModule } from 'src/user/user.module';
import { TeamController } from './team.controller';
import { TeamService } from './team.service';
import { TeamGateway } from './team.gateway';
import { TeamSharedService } from './team.shared.service';
import { AuditLogModule } from 'src/audit-log/audit-log.module';
import { AuthModule } from 'src/auth/auth.module';

@Global()
@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: TeamMember.name,
        schema: teamMemberSchema
      }
    ]),
    forwardRef(() => ProjectsModule), 
    UserModule,
    AuthModule,
    AuditLogModule
  ],
  providers: [TeamSharedService, TeamService, TeamGateway],
  controllers: [TeamController],
  exports: [TeamSharedService, TeamService, TeamGateway]
})
export class TeamModule {}
