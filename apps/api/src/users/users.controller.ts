import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { PublicUser } from '@cricverse/shared-types';
import { z } from 'zod';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { UsersService } from './users.service';

const updateProfileSchema = z.object({
  displayName: z.string().min(2).max(28).optional(),
  avatar: z.string().min(1).max(40).optional(),
});

@Controller('users')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  getMe(@CurrentUser() user: PublicUser) {
    return this.usersService.getMe(user.id);
  }

  @Patch('me')
  updateMe(
    @CurrentUser() user: PublicUser,
    @Body(new ZodValidationPipe(updateProfileSchema)) body: z.infer<typeof updateProfileSchema>,
  ) {
    return this.usersService.updateMe(user.id, body);
  }

  @Get('me/matches')
  getMyMatches(@CurrentUser() user: PublicUser) {
    return this.usersService.getMatchHistory(user.id);
  }
}
