// External imports
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';

// Internal imports
import { AuthGuard } from '../auth/auth.guard';
import { CreatePackageLogDto } from './dto/create-package-log.dto';
import { PackageLog } from './entities/package-log.entity';
import { PackageLogsService } from './package-logs.service';
import { UpdatePackageLogDto } from './dto/update-package-log.dto';
import type { UserRequestInterface } from '../interfaces/auth/UserRequestInterface';

@UseGuards(AuthGuard)
@Controller('package-logs')
export class PackageLogsController {
  constructor(private readonly packageLogsService: PackageLogsService) {}

  @Get()
  async findAll(@Request() req: UserRequestInterface): Promise<PackageLog[]> {
    return await this.packageLogsService.findAll(req.user);
  }

  @Get('by-package/:packageId')
  async findByPackageId(
    @Param('packageId') packageId: string,
    @Request() req: UserRequestInterface,
  ): Promise<PackageLog[]> {
    return await this.packageLogsService.findByPackageId(packageId, req.user);
  }

  @Get(':id')
  async findById(
    @Param('id') id: string,
    @Request() req: UserRequestInterface,
  ): Promise<PackageLog> {
    return await this.packageLogsService.findById(id, req.user);
  }

  @Post()
  async create(
    @Body() createPackageLogDto: CreatePackageLogDto,
    @Request() req: UserRequestInterface,
  ): Promise<PackageLog> {
    return await this.packageLogsService.create(createPackageLogDto, req.user);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updatePackageLogDto: UpdatePackageLogDto,
    @Request() req: UserRequestInterface,
  ): Promise<PackageLog> {
    return await this.packageLogsService.update(
      id,
      updatePackageLogDto,
      req.user,
    );
  }

  @Delete(':id')
  async remove(
    @Param('id') id: string,
    @Request() req: UserRequestInterface,
  ): Promise<void> {
    return await this.packageLogsService.remove(id, req.user);
  }
}
