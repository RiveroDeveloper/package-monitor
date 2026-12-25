// External imports
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';

// Internal imports
import { NEXT_STATUS } from './package-flow';
import { CreatePackageDto } from './dto/create-package.dto';
import { Package } from './entities/package.entity';
import { PackageLog } from '../package-logs/entities/package-log.entity';
import { UpdatePackageDto } from './dto/update-package.dto';
import { UsersService } from '../users/users.service';
import { Warehouse } from '../warehouses/entities/warehouse.entity';
import { WarehousesService } from '../warehouses/warehouses.service';
import { countPackages } from '../warehouses/warehouse-load';
import type { JWTPayloadInterface } from '../interfaces/auth/JWTPayloadInterface';
import type { PackageStatus } from '../types/PackageTypes';

export interface PackageMove {
  status: PackageStatus;
  toWarehouse: Warehouse;
  fromWarehouse?: Warehouse;
  previousStatus?: PackageStatus;
  description?: string | null;
}

@Injectable()
export class PackagesService {
  constructor(
    @InjectRepository(Package)
    private readonly packagesRepository: Repository<Package>,
    private readonly usersService: UsersService,
    private readonly warehousesService: WarehousesService,
    private readonly dataSource: DataSource,
  ) {}

  async create(
    createPackageDto: CreatePackageDto,
    requester: JWTPayloadInterface,
  ): Promise<Package> {
    const { userId, warehouseId, ...packageData } = createPackageDto;
    if (!['Pending', 'At Warehouse'].includes(packageData.status)) {
      throw new ConflictException('A new package starts at a warehouse');
    }

    // Only an admin can register a package in someone else's name.
    const ownerId = requester.role === 'Admin' ? userId : requester.sub;
    const user = await this.usersService.findById(ownerId);
    const warehouse = await this.warehousesService.findById(warehouseId);

    return await this.dataSource.transaction(async (manager) => {
      const saved = await manager.save(
        manager.create(Package, { ...packageData, user, warehouse }),
      );
      await countPackages(manager, warehouse.id);
      await this.assertFits(manager, warehouse.id);
      await manager.save(
        manager.create(PackageLog, {
          package: saved,
          timestamp: new Date(), // the database default drops the milliseconds
          previousStatus: null,
          newStatus: saved.status,
          description: null,
          fromWarehouse: warehouse,
          toWarehouse: warehouse,
        }),
      );
      return await manager.findOneByOrFail(Package, { id: saved.id });
    });
  }

  async findAll(requester: JWTPayloadInterface): Promise<Package[]> {
    return await this.packagesRepository.find({
      where: requester.role === 'Admin' ? {} : { user: { id: requester.sub } },
      order: { updatedAt: 'DESC' },
    });
  }

  /** Someone else's package answers 404, so its existence is not revealed. */
  async findById(id: string, requester: JWTPayloadInterface): Promise<Package> {
    const packageEntity = await this.packagesRepository.findOneBy({ id });

    if (
      !packageEntity ||
      (requester.role !== 'Admin' && packageEntity.user.id !== requester.sub)
    ) {
      throw new NotFoundException(`Package ${id} not found`);
    }

    return packageEntity;
  }

  async update(
    id: string,
    updatePackageDto: UpdatePackageDto,
    requester: JWTPayloadInterface,
  ): Promise<Package> {
    const packageEntity = await this.findById(id, requester);
    const { userId, warehouseId, status, description, price } =
      updatePackageDto;

    if (description !== undefined) packageEntity.description = description;
    if (price !== undefined) packageEntity.price = price;
    if (userId && requester.role === 'Admin') {
      packageEntity.user = await this.usersService.findById(userId);
    }
    const toWarehouse = warehouseId
      ? await this.warehousesService.findById(warehouseId)
      : packageEntity.warehouse;

    await this.dataSource.transaction(async (manager) => {
      const moved =
        (status && status !== packageEntity.status) ||
        toWarehouse.id !== packageEntity.warehouse.id;
      if (moved) {
        await this.move(manager, packageEntity, {
          status: status ?? packageEntity.status,
          toWarehouse,
        });
      } else {
        await manager.save(packageEntity);
      }
    });
    return await this.findById(id, requester);
  }

  /** Moves a package and writes it down: status, warehouse, load and history always change together. */
  async registerMove(
    packageEntity: Package,
    move: PackageMove,
  ): Promise<PackageLog> {
    return await this.dataSource.transaction((manager) =>
      this.move(manager, packageEntity, move),
    );
  }

  async remove(id: string, requester: JWTPayloadInterface): Promise<void> {
    const packageEntity = await this.findById(id, requester);

    await this.dataSource.transaction(async (manager) => {
      await manager.delete(PackageLog, { package: { id } });
      await manager.delete(Package, id);
      await countPackages(manager, packageEntity.warehouse.id);
    });
  }

  private async move(
    manager: EntityManager,
    packageEntity: Package,
    move: PackageMove,
  ): Promise<PackageLog> {
    const origin = packageEntity.warehouse;
    const previousStatus = packageEntity.status;
    const { status, toWarehouse } = move;
    this.checkMove(packageEntity, move);

    packageEntity.status = status;
    packageEntity.warehouse = toWarehouse;
    await manager.save(packageEntity);
    await countPackages(manager, origin.id);

    return await manager.save(
      manager.create(PackageLog, {
        package: packageEntity,
        timestamp: new Date(),
        previousStatus,
        newStatus: status,
        description: move.description ?? null,
        fromWarehouse: origin,
        toWarehouse,
      }),
    );
  }

  private checkMove(
    { status: current, warehouse }: Package,
    { status, toWarehouse, fromWarehouse, previousStatus }: PackageMove,
  ): void {
    if (
      (previousStatus && previousStatus !== current) ||
      (fromWarehouse && fromWarehouse.id !== warehouse.id)
    ) {
      throw new ConflictException('This package has moved in the meantime');
    }
    if (!NEXT_STATUS[current].includes(status)) {
      throw new ConflictException(
        `A package cannot go from ${current} to ${status}`,
      );
    }
    // It is sent once, to any city: its own one is a local delivery
    if (current !== 'At Warehouse' && toWarehouse.id !== warehouse.id) {
      throw new ConflictException(
        'A package only changes city by being sent there',
      );
    }
    if (status === 'Exception' && toWarehouse.id !== warehouse.id) {
      throw new ConflictException('A package is held where it is');
    }
  }

  private async assertFits(manager: EntityManager, id: string): Promise<void> {
    const { name, currentLoad, capacity } = await manager.findOneByOrFail(
      Warehouse,
      { id },
    );
    if (currentLoad > capacity) throw new ConflictException(`${name} is full`);
  }
}
