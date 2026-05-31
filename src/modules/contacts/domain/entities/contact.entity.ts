export interface ContactPersistenceProps {
  id: string;
  workspaceId: string;
  name: string;
  notes?: string | null;
  currentBalanceCents: number;
  openingDebtCents?: number | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export class Contact {
  id!: string;
  workspaceId!: string;
  name!: string;
  notes?: string | null;
  currentBalanceCents!: number;
  openingDebtCents?: number | null;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date | null;

  private constructor() {}

  static create(
    id: string,
    workspaceId: string,
    name: string,
    options?: { notes?: string },
  ): Contact {
    const contact = new Contact();
    contact.id = id;
    contact.workspaceId = workspaceId;
    contact.name = name;
    contact.notes = options?.notes ?? null;
    contact.currentBalanceCents = 0;
    contact.openingDebtCents = null;
    contact.createdAt = new Date();
    contact.updatedAt = new Date();
    return contact;
  }

  static createFromPersistence(props: ContactPersistenceProps): Contact {
    const contact = new Contact();
    contact.id = props.id;
    contact.workspaceId = props.workspaceId;
    contact.name = props.name;
    contact.notes = props.notes;
    contact.currentBalanceCents = props.currentBalanceCents;
    contact.openingDebtCents = props.openingDebtCents ?? null;
    contact.createdAt = props.createdAt;
    contact.updatedAt = props.updatedAt;
    contact.deletedAt = props.deletedAt;
    return contact;
  }

  updateDetails(name: string, options?: { notes?: string | null }): void {
    this.name = name;
    if (options?.notes !== undefined) this.notes = options.notes;
    this.updatedAt = new Date();
  }

  updateOpeningDebt(cents: number | null): void {
    this.openingDebtCents = cents;
    this.updatedAt = new Date();
  }

  updateBalance(newBalanceCents: number): void {
    this.currentBalanceCents = newBalanceCents;
    this.updatedAt = new Date();
  }

  archive(): void {
    this.deletedAt = new Date();
    this.updatedAt = new Date();
  }

  owesUs(): boolean {
    return this.currentBalanceCents > 0;
  }

  weOweThem(): boolean {
    return this.currentBalanceCents < 0;
  }
}
