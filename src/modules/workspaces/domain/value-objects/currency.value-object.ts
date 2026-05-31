import { InvalidArgumentException } from '@common/domain/exceptions';

export class Currency {
  private readonly value: string;

  constructor(code: string) {
    if (!this.isValid(code)) {
      throw new InvalidArgumentException('Código de moneda inválido');
    }
    this.value = code.toUpperCase();
  }

  getValue(): string {
    return this.value;
  }

  equals(other: Currency): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }

  private isValid(code: string): boolean {
    return /^[A-Z]{3}$/.test(code);
  }
}
