export class UserDto {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  avatarColor?: string | null;
  isActive: boolean;
  theme: string;
  createdAt: Date;
}
