// External imports
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

// Internal imports
import { CreateWarehouseDto } from './dto/create-warehouse.dto';
import { UpdateWarehouseDto } from './dto/update-warehouse.dto';
import { Warehouse } from './entities/warehouse.entity';

@Injectable()
export class WarehousesService {
  constructor(
    @InjectRepository(Warehouse)
    private warehousesRepository: Repository<Warehouse>,
  ) {}

  async findAll(): Promise<Warehouse[]> {
    return await this.warehousesRepository.find();
  }

  async findById(id: string): Promise<Warehouse> {
    const warehouse = await this.warehousesRepository.findOneBy({ id });

    if (!warehouse) {
      throw new NotFoundException(`Warehouse #${id} not found`);
    }

    return warehouse;
  }

  async create(createWarehouseDto: CreateWarehouseDto): Promise<Warehouse> {
    const warehouse = this.warehousesRepository.create(createWarehouseDto);
    return await this.warehousesRepository.save(warehouse);
  }

  async update(
    id: string,
    updateWarehouseDto: UpdateWarehouseDto,
  ): Promise<Warehouse> {
    const warehouse = await this.findById(id);
    Object.assign(warehouse, updateWarehouseDto);
    if (warehouse.currentLoad > warehouse.capacity) {
      throw new BadRequestException(
        `There are ${warehouse.currentLoad} packages in ${warehouse.name}`,
      );
    }
    return await this.warehousesRepository.save(warehouse);
  }

  async remove(id: string): Promise<void> {
    const warehouse = await this.warehousesRepository.findOne({
      where: { id },
      relations: {
        packages: true,
        fromWarehouseLogs: true,
        toWarehouseLogs: true,
      },
    });
    if (!warehouse) throw new NotFoundException(`Warehouse #${id} not found`);
    if (
      warehouse.packages.length +
        warehouse.fromWarehouseLogs.length +
        warehouse.toWarehouseLogs.length >
      0
    ) {
      throw new ConflictException(
        `${warehouse.name} is part of the history of some packages`,
      );
    }
    await this.warehousesRepository.delete(id);
  }
}
