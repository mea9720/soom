import { Controller, Post, Get, Param, UseGuards, Request } from '@nestjs/common';
import { FavoritesService } from './favorites.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('favorites')
@UseGuards(AuthGuard('jwt'))
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Post('toggle/:carId')
  async toggleFavorite(@Param('carId') carId: string, @Request() req) {
    return this.favoritesService.toggleFavorite(req.user.userId, carId);
  }

  @Get('status/:carId')
  async isFavorited(@Param('carId') carId: string, @Request() req) {
    const isFav = await this.favoritesService.isFavorited(req.user.userId, carId);
    return { isFavorited: isFav };
  }

  @Get('my')
  async getMyFavorites(@Request() req) {
    return this.favoritesService.getMyFavorites(req.user.userId);
  }
}
