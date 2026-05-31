import { User } from '../../domain/entities/user.entity';
import { UserDto } from '../../application/dto/user.dto';

export class UserPresenter {
  static toDto(user: User): UserDto {
    return {
      id: user.id,
      email: user.getEmail(),
      name: user.name,
      avatarUrl: user.avatarUrl,
      avatarColor: user.avatarColor,
      isActive: user.isActive,
      theme: user.theme,
      createdAt: user.createdAt,
    };
  }
}
