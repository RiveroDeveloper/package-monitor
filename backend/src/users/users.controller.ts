// External imports
import {
  Body,
  ConflictException,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Request,
  UseGuards,
} from '@nestjs/common';

// Internal imports
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';
import type { UserRequestInterface } from '../interfaces/auth/UserRequestInterface';

@UseGuards(AuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @UseGuards(AuthGuard, RolesGuard)
  @Roles('Admin')
  @Get()
  async findAll(): Promise<User[]> {
    return await this.usersService.findAll();
  }

  @Get(':id')
  async findById(
    @Param('id') id: string,
    @Request() req: UserRequestInterface,
  ): Promise<User> {
    if (req.user.role !== 'Admin' && req.user.sub !== id) {
      throw new ForbiddenException('You can only see your own account');
    }
    return await this.usersService.findById(id);
  }

  @UseGuards(AuthGuard, RolesGuard)
  @Roles('Admin')
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @Request() req: UserRequestInterface,
  ): Promise<User> {
    const { role } = updateUserDto;
    if (req.user.sub === id && role && role !== req.user.role) {
      throw new ConflictException('You cannot change your own access');
    }
    return await this.usersService.update(id, updateUserDto);
  }

  @UseGuards(AuthGuard, RolesGuard)
  @Roles('Admin')
  @Delete(':id')
  async remove(
    @Param('id') id: string,
    @Request() req: UserRequestInterface,
  ): Promise<void> {
    if (req.user.sub === id) {
      throw new ConflictException('You cannot delete your own account');
    }
    return await this.usersService.remove(id);
  }
}
