import { Module } from '@nestjs/common';
import { ArenaController } from './arena.controller';
import { ArenaService } from './arena.service';
import { ArenaSocialService } from './arena-social.service';

@Module({
  controllers: [ArenaController],
  providers: [ArenaService, ArenaSocialService],
})
export class ArenaModule {}
