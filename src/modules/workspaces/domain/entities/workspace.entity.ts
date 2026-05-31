import { Currency } from '../value-objects/currency.value-object';

export class Workspace {
  id: string;
  name: string;
  currency: Currency;
  description?: string;
  isActive: boolean;
  weekendMultiplier: number;
  monthlyBudgetCents?: number | null;
  setupCompletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;

  static create(
    id: string,
    name: string,
    currencyCode: string = 'USD',
    description?: string,
  ): Workspace {
    const workspace = new Workspace();
    workspace.id = id;
    workspace.name = name;
    workspace.currency = new Currency(currencyCode);
    workspace.description = description;
    workspace.isActive = true;
    workspace.weekendMultiplier = 1.0;
    workspace.monthlyBudgetCents = null;
    workspace.createdAt = new Date();
    workspace.updatedAt = new Date();
    return workspace;
  }

  static createFromPersistence(props: {
    id: string;
    name: string;
    currency: string;
    description?: string;
    isActive: boolean;
    weekendMultiplier?: number;
    monthlyBudgetCents?: number | null;
    setupCompletedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
    deletedAt?: Date;
  }): Workspace {
    const workspace = new Workspace();
    workspace.id = props.id;
    workspace.name = props.name;
    workspace.currency = new Currency(props.currency);
    workspace.description = props.description;
    workspace.isActive = props.isActive;
    workspace.weekendMultiplier = props.weekendMultiplier ?? 1.0;
    workspace.monthlyBudgetCents = props.monthlyBudgetCents ?? null;
    workspace.setupCompletedAt = props.setupCompletedAt;
    workspace.createdAt = props.createdAt;
    workspace.updatedAt = props.updatedAt;
    workspace.deletedAt = props.deletedAt;
    return workspace;
  }

  updateName(name: string): void {
    this.name = name;
    this.updatedAt = new Date();
  }

  updateWeekendMultiplier(multiplier: number): void {
    this.weekendMultiplier = multiplier;
    this.updatedAt = new Date();
  }

  updateMonthlyBudget(cents: number | null): void {
    this.monthlyBudgetCents = cents;
    this.updatedAt = new Date();
  }

  completeSetup(): void {
    this.setupCompletedAt = new Date();
    this.updatedAt = new Date();
  }

  updateDescription(description: string): void {
    this.description = description;
    this.updatedAt = new Date();
  }

  deactivate(): void {
    this.isActive = false;
    this.updatedAt = new Date();
  }

  isDeleted(): boolean {
    return this.deletedAt !== undefined && this.deletedAt !== null;
  }

  getCurrencyCode(): string {
    return this.currency.getValue();
  }
}
