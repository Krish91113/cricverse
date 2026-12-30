import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuctionSetKey, PlayerRole, PublicUser } from '@cricverse/shared-types';
import { z } from 'zod';
import { AdminGuard } from '../auth/admin.guard';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AdminService } from './admin.service';

const roleEnum = z.enum(['BATTER', 'BOWLER', 'ALL_ROUNDER', 'WICKETKEEPER']);
const setEnum = z.enum([
  'ELITE_MARQUEE',
  'STAR_BATTERS',
  'STAR_BOWLERS',
  'ALL_ROUNDERS',
  'WICKETKEEPERS',
  'OVERSEAS_PICKS',
  'UNCAPPED_PLAYERS',
  'LEGENDS',
  'ACCELERATED',
  'NAME_CHAIN_POOL',
]);

const createPlayerSchema = z.object({
  canonicalName: z.string().min(2).max(80),
  country: z.string().min(2).max(50),
  isOverseas: z.boolean(),
  role: roleEnum,
  battingStyle: z.string().min(2).max(50),
  bowlingStyle: z.string().min(2).max(50),
  rating: z.number().int().min(40).max(99),
  leadership: z.number().int().min(40).max(99),
  basePriceLakhs: z.number().int().min(10).max(1000),
  auctionSet: setEnum,
  isLegend: z.boolean().optional(),
  isUncapped: z.boolean().optional(),
  recentForm: z.string().max(120).nullable().optional(),
  active: z.boolean().optional(),
  aliases: z.array(z.string().min(1).max(80)).optional(),
});

const aliasSchema = z.object({ alias: z.string().min(1).max(80) });
const csvSchema = z.object({ csvText: z.string().min(5).max(500_000) });
const toggleUserSchema = z.object({ disabled: z.boolean() });
const toggleGameSchema = z.object({ enabled: z.boolean() });

@Controller('admin')
@UseGuards(AuthGuard, AdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('metrics')
  getMetrics() {
    return this.adminService.getOverviewMetrics();
  }

  @Get('players')
  listPlayers(@Query('search') search?: string) {
    return this.adminService.listAllPlayers(search);
  }

  @Post('players')
  createPlayer(
    @CurrentUser() user: PublicUser,
    @Body(new ZodValidationPipe(createPlayerSchema)) body: z.infer<typeof createPlayerSchema>,
  ) {
    return this.adminService.createPlayer(user.id, {
      ...body,
      role: body.role as PlayerRole,
      auctionSet: body.auctionSet as AuctionSetKey,
    });
  }

  @Patch('players/:playerId')
  updatePlayer(
    @CurrentUser() user: PublicUser,
    @Param('playerId') playerId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.adminService.updatePlayer(user.id, playerId, body);
  }

  @Post('players/:playerId/aliases')
  addAlias(
    @CurrentUser() user: PublicUser,
    @Param('playerId') playerId: string,
    @Body(new ZodValidationPipe(aliasSchema)) body: z.infer<typeof aliasSchema>,
  ) {
    return this.adminService.addAlias(user.id, playerId, body.alias);
  }

  @Post('players/import-csv')
  @HttpCode(200)
  importCsv(
    @CurrentUser() user: PublicUser,
    @Body(new ZodValidationPipe(csvSchema)) body: z.infer<typeof csvSchema>,
  ) {
    return this.adminService.importPlayersCsv(user.id, body.csvText);
  }

  @Get('users')
  listUsers() {
    return this.adminService.listUsers();
  }

  @Patch('users/:userId/disabled')
  setUserDisabled(
    @CurrentUser() user: PublicUser,
    @Param('userId') userId: string,
    @Body(new ZodValidationPipe(toggleUserSchema)) body: z.infer<typeof toggleUserSchema>,
  ) {
    return this.adminService.setUserDisabled(user.id, userId, body.disabled);
  }

  @Get('games')
  listGames() {
    return this.adminService.listGames();
  }

  @Patch('games/:gameId/enabled')
  setGameEnabled(
    @CurrentUser() user: PublicUser,
    @Param('gameId') gameId: string,
    @Body(new ZodValidationPipe(toggleGameSchema)) body: z.infer<typeof toggleGameSchema>,
  ) {
    return this.adminService.setGameEnabled(user.id, gameId, body.enabled);
  }

  @Get('matches')
  listMatches() {
    return this.adminService.listRecentMatches();
  }

  @Get('matches/:matchId/events')
  getMatchEvents(@Param('matchId') matchId: string) {
    return this.adminService.getMatchEvents(matchId);
  }
}
