import type { Milestone } from '@modules/milestones/domain';
import { MilestoneDto } from '../dto';

export function toMilestoneDto(m: Milestone): MilestoneDto {
  const dto = new MilestoneDto();
  dto.id = m.id;
  dto.workspaceId = m.workspaceId;
  dto.description = m.description;
  dto.amountCents = m.amountCents;
  dto.targetDate = m.targetDate;
  dto.accountId = m.accountId;
  dto.categoryId = m.categoryId;
  dto.createdById = m.createdById;
  dto.isPaid = m.isPaid;
  dto.paidAt = m.paidAt;
  dto.createdAt = m.createdAt;
  dto.updatedAt = m.updatedAt;
  return dto;
}
