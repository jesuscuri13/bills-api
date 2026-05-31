import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, NotFoundException } from '@nestjs/common';
import type { IPasskeyRepository } from '@modules/auth/domain';
import { RemovePasskeyCommand } from './remove-passkey.command';

@CommandHandler(RemovePasskeyCommand)
export class RemovePasskeyHandler implements ICommandHandler<RemovePasskeyCommand> {
  constructor(
    @Inject('IPasskeyRepository') private readonly passkeyRepository: IPasskeyRepository,
  ) {}

  async execute(command: RemovePasskeyCommand): Promise<void> {
    const passkeys = await this.passkeyRepository.findByUserId(command.userId);
    const target = passkeys.find((p) => p.id === command.passkeyId);
    if (!target) throw new NotFoundException('Passkey no encontrada');
    await this.passkeyRepository.delete(command.passkeyId, command.userId);
  }
}
