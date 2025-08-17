import { ApiProperty } from '@nestjs/swagger';

export class TaskStatisticsDto {
  @ApiProperty({ description: 'Total number of tasks' })
  total: number;

  @ApiProperty({ description: 'Number of completed tasks' })
  completed: number;

  @ApiProperty({ description: 'Number of tasks in progress' })
  inProgress: number;

  @ApiProperty({ description: 'Number of pending tasks' })
  pending: number;

  @ApiProperty({ description: 'Number of high priority tasks' })
  highPriority: number;
}