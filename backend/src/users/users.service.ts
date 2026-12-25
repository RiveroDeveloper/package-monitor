// External imports
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

// Internal imports
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './entities/user.entity';

const BCRYPT_ROUNDS = 10;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async findAll(): Promise<User[]> {
    return await this.usersRepository.find();
  }

  async findById(id: string): Promise<User> {
    const user = await this.usersRepository.findOneBy({ id });

    if (!user) {
      throw new NotFoundException(`User ${id} not found`);
    }

    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return await this.usersRepository.findOneBy({ email });
  }

  async create(createUserDto: CreateUserDto): Promise<User> {
    const existingUser = await this.findByEmail(createUserDto.email);

    if (existingUser) {
      throw new BadRequestException('The email address is already in use');
    }

    const hashedPassword = await bcrypt.hash(
      createUserDto.password,
      BCRYPT_ROUNDS,
    );

    const user = this.usersRepository.create({
      ...createUserDto,
      password: hashedPassword,
      role: createUserDto.role ?? 'User',
    });

    return await this.usersRepository.save(user);
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    const current = await this.findById(id);

    if (
      current.role === 'Admin' &&
      updateUserDto.role === 'User' &&
      (await this.usersRepository.countBy({ role: 'Admin' })) === 1
    ) {
      throw new ConflictException('There must be at least one admin');
    }

    const patch: Partial<User> = { ...updateUserDto };

    if (updateUserDto.password) {
      patch.password = await bcrypt.hash(updateUserDto.password, BCRYPT_ROUNDS);
    }

    if (updateUserDto.email) {
      const existingUser = await this.findByEmail(updateUserDto.email);
      if (existingUser && existingUser.id !== id) {
        throw new BadRequestException('The email address is already in use');
      }
    }

    // An empty patch would make TypeORM throw
    if (Object.keys(patch).length > 0) {
      await this.usersRepository.update(id, patch);
    }
    return await this.findById(id);
  }

  async remove(id: string): Promise<void> {
    const user = await this.usersRepository.findOne({
      where: { id },
      relations: { packages: true },
    });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    if (user.packages.length > 0) {
      throw new ConflictException(
        `${user.name} still owns ${user.packages.length} package(s)`,
      );
    }
    await this.usersRepository.delete(id);
  }
}
