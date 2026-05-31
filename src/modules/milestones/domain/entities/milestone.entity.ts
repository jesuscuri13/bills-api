export class Milestone {
  id!: string;
  workspaceId!: string;
  description!: string;
  amountCents!: number;
  targetDate!: Date;
  accountId?: string | null;
  categoryId?: string | null;
  createdById!: string;
  isPaid!: boolean;
  paidAt?: Date | null;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date | null;

  private constructor() {}

  static create(
    id: string,
    workspaceId: string,
    description: string,
    amountCents: number,
    targetDate: Date,
    createdById: string,
    options?: { accountId?: string; categoryId?: string },
  ): Milestone {
    const m = new Milestone();
    m.id = id;
    m.workspaceId = workspaceId;
    m.description = description;
    m.amountCents = amountCents;
    m.targetDate = targetDate;
    m.createdById = createdById;
    m.accountId = options?.accountId ?? null;
    m.categoryId = options?.categoryId ?? null;
    m.isPaid = false;
    m.createdAt = new Date();
    m.updatedAt = new Date();
    return m;
  }

  static createFromPersistence(props: {
    id: string; workspaceId: string; description: string; amountCents: number;
    targetDate: Date; accountId?: string | null; categoryId?: string | null;
    createdById: string; isPaid: boolean; paidAt?: Date | null;
    createdAt: Date; updatedAt: Date; deletedAt?: Date | null;
  }): Milestone {
    const m = new Milestone();
    Object.assign(m, props);
    return m;
  }

  markAsPaid(): void {
    this.isPaid = true;
    this.paidAt = new Date();
    this.updatedAt = new Date();
  }

  update(opts: { description?: string; amountCents?: number; targetDate?: Date; accountId?: string | null; categoryId?: string | null; isPaid?: boolean }): void {
    if (opts.description !== undefined) this.description = opts.description;
    if (opts.amountCents !== undefined) this.amountCents = opts.amountCents;
    if (opts.targetDate !== undefined) this.targetDate = opts.targetDate;
    if ('accountId' in opts) this.accountId = opts.accountId ?? null;
    if ('categoryId' in opts) this.categoryId = opts.categoryId ?? null;
    if (opts.isPaid !== undefined) {
      this.isPaid = opts.isPaid;
      this.paidAt = opts.isPaid ? (this.paidAt ?? new Date()) : null;
    }
    this.updatedAt = new Date();
  }

  softDelete(): void {
    this.deletedAt = new Date();
    this.updatedAt = new Date();
  }
}
