import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable } from '@nestjs/common';
import { TasksService } from '../tasks.service';

@Processor('task-queue')
@Injectable()
export class TaskProcessor extends WorkerHost {
  constructor(private readonly tasksService: TasksService) {
    super();
  }

  async process(job: Job) {
    try {
      switch (job.name) {
        case 'status-update':
          return this.handleStatusUpdate(job);
        case 'batch-process':
          return this.handleBatchProcess(job);
        default:
          throw new Error(`Unknown job type: ${job.name}`);
      }
    } catch (error) {
      throw error;
    }
  }

  private async handleStatusUpdate(job: Job<{ taskId: string; status: string }>) {
    const { taskId, status } = job.data;
    return this.tasksService.updateStatus(taskId, status);
  }

  private async handleBatchProcess(job: Job<{ taskIds: string[]; action: string }>) {
    const { taskIds, action } = job.data;
    return this.tasksService.batchProcess(taskIds, action);
  }
}