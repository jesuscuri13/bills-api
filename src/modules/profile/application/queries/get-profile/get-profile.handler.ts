import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, NotFoundException } from '@nestjs/common';
import type { IUserRepository } from '@modules/auth/domain/repositories/user.repository';
import { UserPresenter } from '@modules/auth/interface/presenters/user.presenter';
import type { UserDto } from '@modules/auth/application/dto/user.dto';
import { GetProfileQuery } from './get-profile.query';

@QueryHandler(GetProfileQuery)
export class GetProfileHandler implements IQueryHandler<GetProfileQuery> {
  constructor(
    @Inject('IUserRepository')
    private readonly userRepo: IUserRepository,
  ) {}

  async execute(query: GetProfileQuery): Promise<UserDto> {
    const user = await this.userRepo.findById(query.userId);
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return UserPresenter.toDto(user);
  }
}
