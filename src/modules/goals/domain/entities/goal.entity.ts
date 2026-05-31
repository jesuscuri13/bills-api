export type GoalType = 'VACATION' | 'EMERGENCY_FUND' | 'PURCHASE' | 'EDUCATION' | 'DEBT_PAYOFF' | 'NET_WORTH' | 'RETIREMENT' | 'CUSTOM';
export type GoalStatus = 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'ABANDONED';

export class Goal {
  id!: string;
  workspaceId!: string;
  name!: string;
  emoji?: string | null;
  color?: string | null;
  type!: GoalType;
  status!: GoalStatus;
  priority!: number;
  targetAmountCents!: number;
  targetDate?: Date | null;
  monthlyTargetCents?: number | null;
  linkedAccountId?: string | null;
  notes?: string | null;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date | null;

  private constructor() {}

  static create(
    id: string,
    workspaceId: string,
    name: string,
    targetAmountCents: number,
    options?: {
      emoji?: string;
      color?: string;
      type?: GoalType;
      status?: GoalStatus;
      priority?: number;
      targetDate?: Date | null;
      monthlyTargetCents?: number | null;
      linkedAccountId?: string | null;
      notes?: string | null;
    },
  ): Goal {
    const g = new Goal();
    g.id = id;
    g.workspaceId = workspaceId;
    g.name = name;
    g.targetAmountCents = targetAmountCents;
    g.emoji = options?.emoji ?? null;
    g.color = options?.color ?? null;
    g.type = options?.type ?? 'CUSTOM';
    g.status = options?.status ?? 'ACTIVE';
    g.priority = options?.priority ?? 0;
    g.targetDate = options?.targetDate ?? null;
    g.monthlyTargetCents = options?.monthlyTargetCents ?? null;
    g.linkedAccountId = options?.linkedAccountId ?? null;
    g.notes = options?.notes ?? null;
    g.createdAt = new Date();
    g.updatedAt = new Date();
    return g;
  }

  static createFromPersistence(props: {
    id: string; workspaceId: string; name: string; emoji?: string | null; color?: string | null;
    type: GoalType; status: GoalStatus; priority: number; targetAmountCents: number;
    targetDate?: Date | null; monthlyTargetCents?: number | null; linkedAccountId?: string | null;
    notes?: string | null; createdAt: Date; updatedAt: Date; deletedAt?: Date | null;
  }): Goal {
    const g = new Goal();
    Object.assign(g, props);
    return g;
  }

  update(opts: {
    name?: string; emoji?: string | null; color?: string | null;
    type?: GoalType; status?: GoalStatus; priority?: number;
    targetAmountCents?: number; targetDate?: Date | null;
    monthlyTargetCents?: number | null; notes?: string | null;
  }): void {
    if (opts.name !== undefined) this.name = opts.name;
    if ('emoji' in opts) this.emoji = opts.emoji ?? null;
    if ('color' in opts) this.color = opts.color ?? null;
    if (opts.type !== undefined) this.type = opts.type;
    if (opts.status !== undefined) this.status = opts.status;
    if (opts.priority !== undefined) this.priority = opts.priority;
    if (opts.targetAmountCents !== undefined) this.targetAmountCents = opts.targetAmountCents;
    if ('targetDate' in opts) this.targetDate = opts.targetDate ?? null;
    if ('monthlyTargetCents' in opts) this.monthlyTargetCents = opts.monthlyTargetCents ?? null;
    if ('notes' in opts) this.notes = opts.notes ?? null;
    this.updatedAt = new Date();
  }

  softDelete(): void {
    this.deletedAt = new Date();
    this.updatedAt = new Date();
  }
}
