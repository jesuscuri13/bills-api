import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import type { IUserRepository } from '@modules/auth/domain';
import { UserNotFoundException } from '@modules/auth/domain';
import { UserDto } from '@modules/auth/application';
import { UserPresenter } from '@modules/auth/interface';
import { GetCurrentUserQuery } from './get-current-user.query';

@QueryHandler(GetCurrentUserQuery)
export class GetCurrentUserHandler
  implements IQueryHandler<GetCurrentUserQuery> {
  constructor(
    @Inject('IUserRepository') private userRepository: IUserRepository,
  ) {}

  async execute(query: GetCurrentUserQuery): Promise<UserDto> {
    const user = await this.userRepository.findById(query.userId);

    if (!user) {
      throw new UserNotFoundException(query.userId);
    }

    return UserPresenter.toDto(user);
  }
}
