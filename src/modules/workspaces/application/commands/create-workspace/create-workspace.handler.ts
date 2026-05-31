import { CommandHandler, ICommandHandler, EventBus } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import type { SubscriptionRepository } from '@modules/subscriptions/domain';
import {
  Workspace,
  WorkspaceMember,
  WorkspaceRoleEnum,
  WorkspaceCreatedDomainEvent,
  MemberAddedDomainEvent,
  MaxWorkspacesExceededException,
} from '@modules/workspaces/domain';
import { generateId } from '@common/utils/id-generator';
import { CreateWorkspaceCommand } from './create-workspace.command';
import { WorkspaceDto } from '@modules/workspaces/application';
import { PrismaService } from '@common/infrastructure/prisma';

@CommandHandler(CreateWorkspaceCommand)
export class CreateWorkspaceHandler implements ICommandHandler<CreateWorkspaceCommand> {
  constructor(
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
    @Inject('SubscriptionRepository')
    private readonly subscriptionRepository: SubscriptionRepository,
    private readonly prisma: PrismaService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: CreateWorkspaceCommand): Promise<WorkspaceDto> {
    const subscription = await this.subscriptionRepository.findByUserId(command.userId);

    if (subscription) {
      const planConfig = await this.prisma.planConfig.findUnique({
        where: { plan: subscription.getPlanValue() as any },
      });

      if (planConfig && planConfig.maxWorkspaces !== -1) {
        const count = await this.workspaceRepository.countByUserId(command.userId);
        if (count >= planConfig.maxWorkspaces) {
          throw new MaxWorkspacesExceededException(planConfig.maxWorkspaces);
        }
      }
    }

    const workspaceId = generateId();
    const workspace = Workspace.create(workspaceId, command.name, command.currency, command.description);
    const savedWorkspace = await this.workspaceRepository.saveWorkspace(workspace);

    const owner = WorkspaceMember.create(generateId(), workspaceId, command.userId, WorkspaceRoleEnum.OWNER);
    await this.workspaceRepository.saveMember(owner);

    this.eventBus.publish(new WorkspaceCreatedDomainEvent(savedWorkspace.id, command.userId, savedWorkspace.name));
    this.eventBus.publish(new MemberAddedDomainEvent(savedWorkspace.id, command.userId, WorkspaceRoleEnum.OWNER));

    return {
      id: savedWorkspace.id,
      name: savedWorkspace.name,
      currency: savedWorkspace.getCurrencyCode(),
      description: savedWorkspace.description,
      isActive: savedWorkspace.isActive,
      weekendMultiplier: savedWorkspace.weekendMultiplier,
      monthlyBudgetCents: savedWorkspace.monthlyBudgetCents ?? null,
      setupCompletedAt: savedWorkspace.setupCompletedAt?.toISOString() ?? null,
      createdAt: savedWorkspace.createdAt,
      updatedAt: savedWorkspace.updatedAt,
    };
  }
}
