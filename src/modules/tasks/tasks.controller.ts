import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, HttpException, HttpStatus, UseInterceptors, NotFoundException, UseFilters } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from './entities/task.entity';
import { TaskStatus } from './enums/task-status.enum';
import { TaskPriority } from './enums/task-priority.enum';
import { RateLimitGuard } from '../../common/guards/rate-limit.guard';
import { RateLimit } from '../../common/decorators/rate-limit.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { PaginatedTasksResponseDto, TaskResponseDto } from './dto/task-response.dto';
import { TaskStatisticsDto } from './dto/task-statistics.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { HttpExceptionFilter } from '@common/filters/http-exception.filter';
import { BatchTasksDto } from './dto/batch-task.dto';

// This guard needs to be implemented or imported from the correct location
// We're intentionally leaving it as a non-working placeholder
// class JwtAuthGuard {}

@ApiTags('tasks')
@Controller('tasks')
@UseFilters(HttpExceptionFilter)
@UseGuards(JwtAuthGuard, RateLimitGuard)
@RateLimit({ limit: 100, windowMs: 60000 })
@ApiBearerAuth()
export class TasksController {
  constructor(
    private readonly tasksService: TasksService
  ) {}

  @Post()
  @RateLimit({ limit: 10, windowMs: 60_000 }) // 10 requests per minute
  @ApiOperation({ summary: 'Create a new task' })
  @ApiResponse({ status: 201, type: TaskResponseDto })
  create(
    @Body() createTaskDto: CreateTaskDto,
    @CurrentUser() user: UserResponseDto,
  ): Promise<TaskResponseDto> {
    return this.tasksService.create(createTaskDto, user);
  }

  @Get()
  @RateLimit({ limit: 30, windowMs: 60_000 }) // 30 requests per minute
  @ApiOperation({ summary: 'Get all tasks with pagination' })
  @ApiQuery({ name: 'status', enum: TaskStatus, required: false })
  @ApiQuery({ name: 'priority', required: false })
  @ApiResponse({ status: 200, type: [PaginatedTasksResponseDto] })
  async findAll(
    @CurrentUser() user: UserResponseDto,
    @Query() pagination: PaginationDto,
    @Query('status') status?: TaskStatus,
    @Query('priority') priority?: TaskPriority,
  ) {
    return this.tasksService.findAll(
      user.id,
      user.role,
      { status, priority },
      { page: pagination.page ?? 1, limit: pagination.limit ?? 10 },
    );
  }

  @Get('stats')
  @RateLimit({ limit: 30, windowMs: 60_000 }) // 30 requests per minute
  @ApiOperation({ summary: 'Get task statistics' })
  @ApiResponse({ 
    status: 200, 
    description: 'Task statistics retrieved successfully',
    type: TaskStatisticsDto 
  })
  async getStats(
    @CurrentUser() user: UserResponseDto
  ): Promise<TaskStatisticsDto> {
    return this.tasksService.getStatistics(user.id);
  }

  @Get(':id')
  @RateLimit({ limit: 60, windowMs: 60_000 }) // 60 requests per minute
  @ApiOperation({ summary: 'Get a task by ID' })
  @ApiResponse({ status: 200, type: TaskResponseDto })
  findOne(
    @Param('id') id: string,
    @CurrentUser() user: UserResponseDto,
  ): Promise<TaskResponseDto> {
    return this.tasksService.findOne(id, user.id);
  }

  @Patch(':id')
  @RateLimit({ limit: 20, windowMs: 60_000 }) // 20 requests per minute
  @ApiOperation({ summary: 'Update a task' })
  @ApiResponse({ 
    status: 200, 
    description: 'Task updated successfully',
    type: TaskResponseDto 
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Task not found' 
  })
  async update(
    @Param('id') id: string,
    @Body() updateTaskDto: UpdateTaskDto,
    @CurrentUser() user: UserResponseDto,
  ): Promise<TaskResponseDto> {
    try {
      return await this.tasksService.update(id, updateTaskDto, user.id);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new NotFoundException(`Task with ID ${id} not found`);
      }
      throw error;
    }
  }

  @Delete(':id')
  @RateLimit({ limit: 20, windowMs: 60_000 }) // 15 requests per minute
  @ApiOperation({ summary: 'Delete a task' })
  @ApiResponse({ 
    status: 200, 
    description: 'Task deleted successfully' 
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Task not found' 
  })
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: UserResponseDto,
  ): Promise<{ message: string }> {
    try {
      await this.tasksService.remove(id, user.id);
      return { message: 'Task deleted successfully' };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new NotFoundException(`Task with ID ${id} not found`);
      }
      throw error;
    }
  }
  
  @Post('batch')
  @RateLimit({ limit: 50, windowMs: 60_000 }) // 5 requests per minute
  @ApiOperation({ summary: 'Batch process tasks' })
  @ApiResponse({ status: 202 })
  async batchProcess(
    @Body() batchTasksDto : BatchTasksDto,
    @CurrentUser() user: UserResponseDto,
  ) {
    await this.tasksService.batchProcess(batchTasksDto);
    return { message: 'Batch processing started' };
  }
} 