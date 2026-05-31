export class RecurringTransactionNotFoundException extends Error {
  constructor(id: string) {
    super(`Recurring transaction not found: ${id}`);
  }
}
