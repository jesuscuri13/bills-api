import { SubscriptionDto } from '../../application';

export class SubscriptionPresenter {
  id!: string;
  userId!: string;
  plan!: string;
  status!: string;
  trialEndsAt?: Date | null;
  currentPeriodStart?: Date | null;
  currentPeriodEnd?: Date | null;
  cancelledAt?: Date | null;
  createdAt!: Date;
  updatedAt!: Date;

  static fromDto(dto: SubscriptionDto): SubscriptionPresenter {
    const presenter = new SubscriptionPresenter();
    presenter.id = dto.id;
    presenter.userId = dto.userId;
    presenter.plan = dto.plan;
    presenter.status = dto.status;
    presenter.trialEndsAt = dto.trialEndsAt;
    presenter.currentPeriodStart = dto.currentPeriodStart;
    presenter.currentPeriodEnd = dto.currentPeriodEnd;
    presenter.cancelledAt = dto.cancelledAt;
    presenter.createdAt = dto.createdAt;
    presenter.updatedAt = dto.updatedAt;
    return presenter;
  }
}
