import { TaskStatus } from '../enums/task-status.enum';
import { TaskPriority } from '../enums/task-priority.enum';

export interface TaskFilters {
  status?: TaskStatus;
  priority?: TaskPriority;
  search?: string; // For text search if needed
}