import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import type { Request } from 'express';
import { NeedLogin } from '@lark-apaas/fullstack-nestjs-core';
import type {
  ArenaCallResponse,
  CertificateResponse,
  DailyInfo,
  FriendsResponse,
  HintResponse,
  LeaderboardResponse,
  LevelDetailResponse,
  LevelProgress,
  LevelsResponse,
  MeResponse,
  MergeGuestResponse,
  ProfileAckResponse,
  PublicProfileResponse,
  SubmitFlagResponse,
  UserProfileSummary,
  UserSearchResponse,
  WrongBookResponse,
} from '@shared/api.interface';
import { ArenaService } from './arena.service';
import { ArenaSocialService } from './arena-social.service';
import { resolveArenaUserId } from './arena-identity';
import {
  AddFriendDto,
  ArenaCallDto,
  MasterLevelDto,
  MergeGuestDto,
  SubmitFlagDto,
  UpdateModeDto,
  UpdateNicknameDto,
} from './arena.dto';

@Controller('api/arena')
export class ArenaController {
  constructor(
    private readonly arenaService: ArenaService,
    private readonly socialService: ArenaSocialService,
  ) {}

  @Get('me')
  getMe(@Req() req: Request): Promise<MeResponse> {
    return this.arenaService.getMe(resolveArenaUserId(req));
  }

  @Patch('me')
  updateNickname(
    @Req() req: Request,
    @Body() dto: UpdateNicknameDto,
  ): Promise<{ profile: UserProfileSummary }> {
    return this.arenaService.updateNickname(resolveArenaUserId(req), dto.nickname);
  }

  @Post('me/warmup')
  completeWarmup(@Req() req: Request): Promise<ProfileAckResponse> {
    return this.arenaService.completeWarmup(resolveArenaUserId(req));
  }

  @Patch('me/mode')
  updateMode(@Req() req: Request, @Body() dto: UpdateModeDto): Promise<ProfileAckResponse> {
    return this.arenaService.updateMode(resolveArenaUserId(req), dto.beginnerMode);
  }

  @Post('guest/merge')
  @NeedLogin()
  mergeGuest(
    @Req() req: Request,
    @Body() dto: MergeGuestDto,
  ): Promise<MergeGuestResponse> {
    return this.arenaService.mergeGuestProgress(resolveArenaUserId(req), dto.guestId);
  }

  @Get('levels')
  getLevels(@Req() req: Request): Promise<LevelsResponse> {
    return this.arenaService.getLevels(resolveArenaUserId(req));
  }

  @Get('levels/:levelId')
  getLevelDetail(
    @Req() req: Request,
    @Param('levelId') levelId: string,
  ): Promise<LevelDetailResponse> {
    return this.arenaService.getLevelDetail(resolveArenaUserId(req), levelId);
  }

  @Post('levels/:levelId/arena')
  callArena(
    @Req() req: Request,
    @Param('levelId') levelId: string,
    @Body() dto: ArenaCallDto,
  ): Promise<ArenaCallResponse> {
    return this.arenaService.callArena(resolveArenaUserId(req), levelId, dto);
  }

  @Post('levels/:levelId/hint')
  requestHint(
    @Req() req: Request,
    @Param('levelId') levelId: string,
  ): Promise<HintResponse> {
    return this.arenaService.requestHint(resolveArenaUserId(req), levelId);
  }

  @Post('levels/:levelId/submit')
  submitFlag(
    @Req() req: Request,
    @Param('levelId') levelId: string,
    @Body() dto: SubmitFlagDto,
  ): Promise<SubmitFlagResponse> {
    return this.arenaService.submitFlag(resolveArenaUserId(req), levelId, dto.flag);
  }

  @Post('levels/:levelId/master')
  setMastered(
    @Req() req: Request,
    @Param('levelId') levelId: string,
    @Body() dto: MasterLevelDto,
  ): Promise<{ progress: LevelProgress }> {
    return this.arenaService.setMastered(resolveArenaUserId(req), levelId, dto.mastered);
  }

  @Get('leaderboard')
  getLeaderboard(
    @Req() req: Request,
    @Query('scope') scope?: string,
  ): Promise<LeaderboardResponse> {
    return this.socialService.getLeaderboard(resolveArenaUserId(req), scope);
  }

  @Get('daily')
  getDaily(@Req() req: Request): Promise<DailyInfo> {
    return this.arenaService.getDaily(resolveArenaUserId(req));
  }

  @Get('profile/:userId')
  getPublicProfile(
    @Req() req: Request,
    @Param('userId') userId: string,
  ): Promise<PublicProfileResponse> {
    return this.socialService.getPublicProfile(resolveArenaUserId(req), userId);
  }

  @Get('friends')
  getFriends(@Req() req: Request): Promise<FriendsResponse> {
    return this.socialService.getFriends(resolveArenaUserId(req));
  }

  @Post('friends')
  addFriend(@Req() req: Request, @Body() dto: AddFriendDto): Promise<FriendsResponse> {
    return this.socialService.addFriend(resolveArenaUserId(req), dto.userId);
  }

  @Delete('friends/:userId')
  removeFriend(
    @Req() req: Request,
    @Param('userId') userId: string,
  ): Promise<FriendsResponse> {
    return this.socialService.removeFriend(resolveArenaUserId(req), userId);
  }

  @Get('users/search')
  searchUsers(
    @Req() req: Request,
    @Query('q') q?: string,
  ): Promise<UserSearchResponse> {
    return this.socialService.searchUsers(resolveArenaUserId(req), q);
  }

  @Get('wrongbook')
  getWrongBook(@Req() req: Request): Promise<WrongBookResponse> {
    return this.arenaService.getWrongBook(resolveArenaUserId(req));
  }

  @Get('certificate')
  getCertificate(@Req() req: Request): Promise<CertificateResponse> {
    return this.arenaService.getCertificate(resolveArenaUserId(req));
  }
}
