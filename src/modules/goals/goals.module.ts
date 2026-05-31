import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { WorkspacesModule } from '@modules/workspaces/workspaces.module';
import { CommonModule } from '@common/common.module';
import { GoalsController } from './interface';
import {
  CreateGoalHandler, UpdateGoalHandler, DeleteGoalHandler,
  CreateGoalEntryHandler, DeleteGoalEntryHandler,
  GetGoalsHandler,
} from './application';
import { GoalRepositoryImpl } from './infrastructure';

const commandHandlers = [CreateGoalHandler, UpdateGoalHandler, DeleteGoalHandler, CreateGoalEntryHandler, DeleteGoalEntryHandler];
const queryHandlers = [GetGoalsHandler];

@Module({
  imports: [CqrsModule, CommonModule, WorkspacesModule],
  controllers: [GoalsController],
  providers: [
    ...commandHandlers,
    ...queryHandlers,
    { provide: 'IGoalRepository', useClass: GoalRepositoryImpl },
  ],
})
export class GoalsModule {}
