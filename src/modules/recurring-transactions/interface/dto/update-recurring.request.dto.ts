export class UpdateRecurringRequestDto {
  description?: string;
  amountCents?: number;
  categoryId?: string | null;
  contactId?: string | null;
  endDate?: string | null;
  isActive?: boolean;
}
