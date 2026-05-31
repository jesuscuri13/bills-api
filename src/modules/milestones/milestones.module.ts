import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { WorkspacesModule } from '@modules/workspaces/workspaces.module';
import { CommonModule } from '@common/common.module';
import { MilestonesController, SafeToSpendController } from './interface';
import {
  CreateMilestoneHandler, UpdateMilestoneHandler, DeleteMilestoneHandler,
  GetMilestonesHandler, GetSafeToSpendHandler,
} from './application';
import { MilestoneRepositoryImpl } from './infrastructure';

const commandHandlers = [CreateMilestoneHandler, UpdateMilestoneHandler, DeleteMilestoneHandler];
const queryHandlers = [GetMilestonesHandler, GetSafeToSpendHandler];

@Module({
  imports: [CqrsModule, CommonModule, WorkspacesModule],
  controllers: [MilestonesController, SafeToSpendController],
  providers: [
    ...commandHandlers,
    ...queryHandlers,
    { provide: 'IMilestoneRepository', useClass: MilestoneRepositoryImpl },
  ],
})
export class MilestonesModule {}
