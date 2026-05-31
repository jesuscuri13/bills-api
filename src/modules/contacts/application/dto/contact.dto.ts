export class ContactDto {
  id!: string;
  workspaceId!: string;
  name!: string;
  notes?: string | null;
  currentBalanceCents!: number;
  openingDebtCents!: number | null;
  createdAt!: Date;
  updatedAt!: Date;
}
