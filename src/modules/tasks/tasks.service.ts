import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from './entities/task.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { TaskStatus } from './enums/task-status.enum';
import { PaginatedTasksResponseDto, TaskResponseDto } from './dto/task-response.dto';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { TaskMapper } from './mappers/task.mapper';
import { TaskPriority } from './enums/task-priority.enum';
import { TaskStatisticsDto } from './dto/task-statistics.dto';
import { RedisService } from '../../common/cache/redis.service';
import { TaskFilters } from './interfaces/task-filter.interface';
import { BatchTasksDto } from './dto/batch-task.dto';
import { plainToInstance } from 'class-transformer';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private tasksRepository: Repository<Task>,
    @InjectQueue('task-processing')
    private readonly taskQueue: Queue,
    private readonly redisService: RedisService,
  ) {}

  async create(createTaskDto: CreateTaskDto, user: UserResponseDto): Promise<TaskResponseDto> {
    const task = await this.tasksRepository.manager.transaction(async (manager) => {
      const task = this.tasksRepository.create({
        ...createTaskDto,
        userId: user.id,
      });
      const savedTask = await manager.save(task);

      await this.taskQueue.add('task-status-update', {
        taskId: savedTask.id,
        status: savedTask.status,
      });

      return savedTask;
    });

    return TaskMapper.toDto(task);
  }

  async findAll(
    userId: string,
    userRole: string,
    filters: TaskFilters,
    pagination: { page: number; limit: number },
  ): Promise<PaginatedTasksResponseDto> {
    const where: any = {};

    if (userRole !== 'admin') {
      where.userId = userId;
    } 

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.priority) {
      where.priority = filters.priority;
    }
  
    const [tasks, count] = await this.tasksRepository.findAndCount({
      where,
      skip: (pagination.page - 1) * pagination.limit,
      take: pagination.limit,
      order: { createdAt: 'DESC' },
    });
  
    return {
      data: tasks.map(task => plainToInstance(TaskResponseDto, task)),
      meta: {
        total: count,
        page: pagination.page,
        limit: pagination.limit,
        totalPages: Math.ceil(count / pagination.limit),
      }
    };
  }

  async findOne(id: string, userId: string): Promise<TaskResponseDto> {
    const task = await this.tasksRepository.findOne({ 
      where: { id, userId },
      relations: ['user'],
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    return TaskMapper.toDto(task);
  }

  async update(
    id: string,
    updateTaskDto: UpdateTaskDto,
    userId: string,
  ): Promise<TaskResponseDto> {
      const task = await this.tasksRepository.findOne({ 
        where: { id, userId },
        relations: ['user']
      });

      if (!task) {
        throw new NotFoundException(`Task with ID ${id} not found`);
      }

      const updatedTask = this.tasksRepository.merge(task, updateTaskDto);
      const savedTask = await this.tasksRepository.save(updatedTask);

      if (updateTaskDto.status && task.status !== updateTaskDto.status) {
        await this.taskQueue.add('task-status-update', {
          taskId: id,
          status: updateTaskDto.status,
        });
      }

      return TaskMapper.toDto(savedTask);
  }

  async remove(id: string, userId: string): Promise<void> {
    const result = await this.tasksRepository.delete({ id, userId });
    if (result.affected === 0) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }
  }

  async findByStatus(
    status: TaskStatus,
    userId: string,
    pagination: { page: number; limit: number } = { page: 1, limit: 10 },
  ): Promise<{ tasks: TaskResponseDto[]; count: number }> {
    const [tasks, count] = await this.tasksRepository.findAndCount({
      where: { status, userId },
      skip: (pagination.page - 1) * pagination.limit,
      take: pagination.limit,
      order: { createdAt: 'DESC' },
    });

    return {
      tasks: tasks.map(TaskMapper.toDto),
      count,
    };
  }

  async updateStatus(id: string, status: string): Promise<TaskResponseDto> {
    const task = await this.tasksRepository.findOne({ where: { id } });
    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    task.status = status as TaskStatus;
    const updatedTask = await this.tasksRepository.save(task);
    return TaskMapper.toDto(updatedTask);
  }

  async batchProcess(batchTasksDto: BatchTasksDto): Promise<void> {
    await this.taskQueue.addBulk(
      batchTasksDto.taskIds.map((taskId) => ({
        name: 'task-status-update',
        data: { taskId, status: batchTasksDto.action === 'COMPLETED' ? TaskStatus.COMPLETED : TaskStatus.CANCELLED },
      })),
    );
  }

  async getStatistics(userId: string): Promise<TaskStatisticsDto> {
    const cacheKey = `user:${userId}:task_stats`;
    const cached = await this.redisService.get(cacheKey);
    
    if (cached) {
      return JSON.parse(cached);
    }

    const result = await this.tasksRepository
      .createQueryBuilder('task')
      .select([
        'COUNT(task.id) as total',
        `SUM(CASE WHEN task.status = '${TaskStatus.COMPLETED}' THEN 1 ELSE 0 END) as completed`,
        `SUM(CASE WHEN task.status = '${TaskStatus.IN_PROGRESS}' THEN 1 ELSE 0 END) as inProgress`,
        `SUM(CASE WHEN task.status = '${TaskStatus.PENDING}' THEN 1 ELSE 0 END) as pending`,
        `SUM(CASE WHEN task.priority = '${TaskPriority.HIGH}' THEN 1 ELSE 0 END) as highPriority`,
      ])
      .where('task.userId = :userId', { userId })
      .getRawOne();
  
      const stats = {
        total: parseInt(result.total) || 0,
        completed: parseInt(result.completed) || 0,
        inProgress: parseInt(result.inProgress) || 0,
        pending: parseInt(result.pending) || 0,
        highPriority: parseInt(result.highPriority) || 0,
      };
    
      await this.redisService.set(cacheKey, JSON.stringify(stats), 300); // Cache for 5 minutes
      return stats;
  }
}
