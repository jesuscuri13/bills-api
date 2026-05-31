export class GoalEntry {
  id!: string;
  goalId!: string;
  amountCents!: number;
  date!: Date;
  note?: string | null;
  sourceAccountId?: string | null;
  createdAt!: Date;
  deletedAt?: Date | null;

  private constructor() {}

  static create(
    id: string,
    goalId: string,
    amountCents: number,
    date: Date,
    options?: { note?: string; sourceAccountId?: string },
  ): GoalEntry {
    const e = new GoalEntry();
    e.id = id;
    e.goalId = goalId;
    e.amountCents = amountCents;
    e.date = date;
    e.note = options?.note ?? null;
    e.sourceAccountId = options?.sourceAccountId ?? null;
    e.createdAt = new Date();
    return e;
  }

  static createFromPersistence(props: {
    id: string; goalId: string; amountCents: number; date: Date;
    note?: string | null; sourceAccountId?: string | null;
    createdAt: Date; deletedAt?: Date | null;
  }): GoalEntry {
    const e = new GoalEntry();
    Object.assign(e, props);
    return e;
  }

  softDelete(): void {
    this.deletedAt = new Date();
  }
}
