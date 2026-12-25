// External imports
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

// Internal imports
import { CreatePackageLogDto } from './dto/create-package-log.dto';
import { PackageLog } from './entities/package-log.entity';
import { PackagesService } from '../packages/packages.service';
import { UpdatePackageLogDto } from './dto/update-package-log.dto';
import { WarehousesService } from '../warehouses/warehouses.service';
import type { JWTPayloadInterface } from '../interfaces/auth/JWTPayloadInterface';

@Injectable()
export class PackageLogsService {
  constructor(
    @InjectRepository(PackageLog)
    private readonly packageLogsRepository: Repository<PackageLog>,
    private readonly packagesService: PackagesService,
    private readonly warehousesService: WarehousesService,
  ) {}

  /** Registering an event also moves the package: its status and warehouse follow the history. */
  async create(
    createPackageLogDto: CreatePackageLogDto,
    requester: JWTPayloadInterface,
  ): Promise<PackageLog> {
    const { packageId, fromWarehouseId, toWarehouseId, ...logData } =
      createPackageLogDto;

    const packageEntity = await this.packagesService.findById(
      packageId,
      requester,
    );
    const status = logData.newStatus ?? packageEntity.status;

    if (
      fromWarehouseId === toWarehouseId &&
      status === (logData.previousStatus ?? packageEntity.status)
    ) {
      throw new BadRequestException(
        'An event must change the status or the warehouse',
      );
    }

    return await this.packagesService.registerMove(packageEntity, {
      status,
      previousStatus: logData.previousStatus,
      description: logData.description,
      fromWarehouse: await this.warehousesService.findById(fromWarehouseId),
      toWarehouse: await this.warehousesService.findById(toWarehouseId),
    });
  }

  async findAll(requester: JWTPayloadInterface): Promise<PackageLog[]> {
    return await this.packageLogsRepository.find({
      where:
        requester.role === 'Admin'
          ? {}
          : { package: { user: { id: requester.sub } } },
      order: { timestamp: 'DESC' },
    });
  }

  async findById(
    id: string,
    requester: JWTPayloadInterface,
  ): Promise<PackageLog> {
    const log = await this.packageLogsRepository.findOneBy({ id });

    if (
      !log ||
      (requester.role !== 'Admin' && log.package.user.id !== requester.sub)
    ) {
      throw new NotFoundException(`PackageLog ${id} not found`);
    }

    return log;
  }

  async findByPackageId(
    packageId: string,
    requester: JWTPayloadInterface,
  ): Promise<PackageLog[]> {
    await this.packagesService.findById(packageId, requester);

    return await this.packageLogsRepository.find({
      where: { package: { id: packageId } },
      order: { timestamp: 'DESC' },
    });
  }

  /** Corrects what was written down; the package itself does not move. */
  async update(
    id: string,
    updatePackageLogDto: UpdatePackageLogDto,
    requester: JWTPayloadInterface,
  ): Promise<PackageLog> {
    const { packageId, fromWarehouseId, toWarehouseId, ...logData } =
      updatePackageLogDto;

    const log = await this.findById(id, requester);
    Object.assign(log, logData);

    if (packageId) {
      log.package = await this.packagesService.findById(packageId, requester);
    }
    if (fromWarehouseId) {
      log.fromWarehouse =
        await this.warehousesService.findById(fromWarehouseId);
    }
    if (toWarehouseId) {
      log.toWarehouse = await this.warehousesService.findById(toWarehouseId);
    }
    if (
      log.fromWarehouse.id === log.toWarehouse.id &&
      log.previousStatus === log.newStatus
    ) {
      throw new BadRequestException(
        'An event must change the status or the warehouse',
      );
    }

    return await this.packageLogsRepository.save(log);
  }

  async remove(id: string, requester: JWTPayloadInterface): Promise<void> {
    await this.findById(id, requester);
    await this.packageLogsRepository.delete(id);
  }
}
