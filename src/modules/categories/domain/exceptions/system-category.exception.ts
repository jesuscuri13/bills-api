export class SystemCategoryException extends Error {
  constructor(id: string) {
    super(`Cannot modify system category: ${id}`);
    this.name = 'SystemCategoryException';
  }
}
