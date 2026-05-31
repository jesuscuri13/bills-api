import { EventsHandler, IEventHandler, EventBus } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import { UserRegisteredDomainEvent } from '../../domain/events';
import { WorkspaceCreatedDomainEvent } from '@modules/workspaces/domain';
import { PrismaService } from '@common/infrastructure/prisma';
import { generateId } from '@common/utils/id-generator';

@EventsHandler(UserRegisteredDomainEvent)
export class UserRegisteredEventHandler
  implements IEventHandler<UserRegisteredDomainEvent> {
  private readonly logger = new Logger('UserRegisteredEventHandler');

  constructor(
    private readonly prisma: PrismaService,
    private readonly eventBus: EventBus,
  ) {}

  async handle(event: UserRegisteredDomainEvent) {
    const workspaceId = generateId();
    const memberId = generateId();

    try {
      this.logger.log(`Starting onboarding for user: ${event.userId}`);

      await this.prisma.$transaction([
        this.prisma.subscription.create({
          data: {
            id: generateId(),
            userId: event.userId,
            plan: 'FREE',
            status: 'TRIAL',
          },
        }),
        this.prisma.workspace.create({
          data: {
            id: workspaceId,
            name: 'Mi Workspace',
            defaultCurrency: 'PEN',
            isActive: true,
          },
        }),
        this.prisma.workspaceMember.create({
          data: {
            id: memberId,
            workspaceId,
            userId: event.userId,
            role: 'OWNER',
            joinedAt: new Date(),
          },
        }),
      ]);

      this.logger.log(`Onboarding completed successfully for user: ${event.userId}`);
      this.eventBus.publish(new WorkspaceCreatedDomainEvent(workspaceId, event.userId, 'Mi Workspace'));
    } catch (error) {
      this.logger.error(
        `Onboarding failed for user ${event.userId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
