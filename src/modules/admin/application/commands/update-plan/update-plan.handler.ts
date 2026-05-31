import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import { UpdatePlanCommand } from './update-plan.command';

@CommandHandler(UpdatePlanCommand)
export class UpdatePlanHandler implements ICommandHandler<UpdatePlanCommand> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(cmd: UpdatePlanCommand) {
    const existing = await this.prisma.planConfig.findUnique({ where: { plan: cmd.plan as any } });
    if (!existing) throw new NotFoundException(`Plan not found: ${cmd.plan}`);

    return this.prisma.planConfig.update({
      where: { plan: cmd.plan as any },
      data: cmd.updates,
    });
  }
}
