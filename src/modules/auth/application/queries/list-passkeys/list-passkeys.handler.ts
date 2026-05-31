import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import type { IPasskeyRepository } from '@modules/auth/domain';
import { ListPasskeysQuery } from './list-passkeys.query';

@QueryHandler(ListPasskeysQuery)
export class ListPasskeysHandler implements IQueryHandler<ListPasskeysQuery> {
  constructor(
    @Inject('IPasskeyRepository') private readonly passkeyRepository: IPasskeyRepository,
  ) {}

  async execute(query: ListPasskeysQuery): Promise<unknown[]> {
    const passkeys = await this.passkeyRepository.findByUserId(query.userId);
    return passkeys.map((pk) => ({
      id: pk.id,
      name: pk.name,
      deviceType: pk.deviceType,
      backedUp: pk.backedUp,
      createdAt: pk.createdAt,
      lastUsedAt: pk.lastUsedAt,
    }));
  }
}
