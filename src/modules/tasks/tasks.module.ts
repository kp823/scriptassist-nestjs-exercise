import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { TasksService } from './tasks.service';
import { TasksController } from './tasks.controller';
import { Task } from './entities/task.entity';
import { TaskProcessor } from './processors/task.processor';
import { RedisModule } from '../../common/cache/redis.module';
import { UsersModule } from '../users/users.module';
import { LoggingInterceptor } from '@common/interceptors/logging.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';

@Module({
  imports: [
    TypeOrmModule.forFeature([Task]),
    BullModule.registerQueueAsync({
      name: 'task-queue',
      useFactory: () => ({
        connection: {
          host: process.env.REDIS_HOST || 'localhost',
          port: parseInt(process.env.REDIS_PORT || '6379', 10),
        },
        defaultJobOptions: {
          removeOnComplete: true,
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 1000,
          },
        },
      }),
    }),
    RedisModule,
    UsersModule,
  ],
  controllers: [TasksController],
  providers: [
    TasksService, 
    TaskProcessor,
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
  ],
  exports: [TasksService],
})
export class TasksModule {}