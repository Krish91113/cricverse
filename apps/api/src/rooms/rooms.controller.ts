import {
  BadRequestException,
  Body,
  Controller,
  forwardRef,
  Get,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuctionSettings, GameKey, NameChainSettings, PublicUser } from '@cricverse/shared-types';
import { z } from 'zod';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { RateLimitService } from '../common/rate-limit.service';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { MatchesService } from '../matches/matches.service';
import { ArenaGateway } from '../realtime/arena.gateway';
import { RoomsService } from './rooms.service';

const createRoomSchema = z.object({
  gameKey: z.enum(['name-chain', 'auction']),
  settings: z.record(z.unknown()).optional(),
});

const joinRoomSchema = z.object({
  code: z.string().min(4).max(12),
});

const readySchema = z.object({
  isReady: z.boolean(),
});

const franchiseSchema = z.object({
  franchiseKey: z.string().min(2).max(40),
});

const lockSchema = z.object({
  locked: z.boolean(),
});

@Controller()
export class RoomsController {
  constructor(
    private readonly roomsService: RoomsService,
    private readonly matchesService: MatchesService,
    private readonly rateLimit: RateLimitService,
    @Inject(forwardRef(() => ArenaGateway))
    private readonly arenaGateway: ArenaGateway,
  ) {}

  @Get('games')
  listGames() {
    return this.roomsService.listGames();
  }

  @Post('rooms')
  @UseGuards(AuthGuard)
  createRoom(
    @CurrentUser() user: PublicUser,
    @Body(new ZodValidationPipe(createRoomSchema)) body: z.infer<typeof createRoomSchema>,
  ) {
    return this.roomsService.createRoom(
      user.id,
      body.gameKey as GameKey,
      body.settings as Partial<NameChainSettings> | Partial<AuctionSettings> | undefined,
    );
  }

  @Post('rooms/join')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  async joinByCode(
    @CurrentUser() user: PublicUser,
    @Req() req: Request,
    @Body(new ZodValidationPipe(joinRoomSchema)) body: z.infer<typeof joinRoomSchema>,
  ) {
    const key = `join:${user.id}:${req.ip || 'local'}`;
    if (!this.rateLimit.check(key, 30, 60_000)) {
      throw new BadRequestException({
        code: 'RATE_LIMITED',
        message: 'Too many room code attempts. Please wait a moment.',
      });
    }
    const { room, joined } = await this.roomsService.joinByCode(user.id, body.code);
    this.arenaGateway.broadcastRoomState(
      room,
      joined ? { userId: user.id, displayName: user.displayName } : undefined,
    );
    return room;
  }

  @Get('rooms/code/:code')
  @UseGuards(AuthGuard)
  getRoomByCode(@Param('code') code: string) {
    return this.roomsService.getRoomByCode(code);
  }

  @Get('rooms/:roomId')
  @UseGuards(AuthGuard)
  getRoom(@Param('roomId') roomId: string) {
    return this.roomsService.getRoom(roomId);
  }

  @Patch('rooms/:roomId/settings')
  @UseGuards(AuthGuard)
  updateSettings(
    @CurrentUser() user: PublicUser,
    @Param('roomId') roomId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.roomsService.updateSettings(
      user.id,
      roomId,
      body as Partial<NameChainSettings> | Partial<AuctionSettings>,
    );
  }

  @Post('rooms/:roomId/ready')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  async setReady(
    @CurrentUser() user: PublicUser,
    @Param('roomId') roomId: string,
    @Body(new ZodValidationPipe(readySchema)) body: z.infer<typeof readySchema>,
  ) {
    const room = await this.roomsService.setReady(user.id, roomId, body.isReady);
    this.arenaGateway.broadcastRoomState(room);
    return room;
  }

  @Post('rooms/:roomId/franchise')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  async selectFranchise(
    @CurrentUser() user: PublicUser,
    @Param('roomId') roomId: string,
    @Body(new ZodValidationPipe(franchiseSchema)) body: z.infer<typeof franchiseSchema>,
  ) {
    const room = await this.roomsService.selectFranchise(user.id, roomId, body.franchiseKey);
    this.arenaGateway.broadcastRoomState(room);
    return room;
  }

  @Post('rooms/:roomId/lock')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  setLocked(
    @CurrentUser() user: PublicUser,
    @Param('roomId') roomId: string,
    @Body(new ZodValidationPipe(lockSchema)) body: z.infer<typeof lockSchema>,
  ) {
    return this.roomsService.setLocked(user.id, roomId, body.locked);
  }

  @Post('rooms/:roomId/leave')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  leaveRoom(@CurrentUser() user: PublicUser, @Param('roomId') roomId: string) {
    return this.roomsService.leaveRoom(user.id, roomId);
  }

  @Post('rooms/:roomId/start')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  startMatch(@CurrentUser() user: PublicUser, @Param('roomId') roomId: string) {
    return this.matchesService.startMatch(user.id, roomId);
  }

  @Post('rooms/:roomId/rematch')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  rematch(@CurrentUser() user: PublicUser, @Param('roomId') roomId: string) {
    return this.roomsService.createRematchRoom(user.id, roomId);
  }
}
