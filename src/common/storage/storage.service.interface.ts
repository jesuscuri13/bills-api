export interface IStorageService {
  upload(buffer: Buffer, filename: string, mimetype: string): Promise<string>;
  delete(url: string): Promise<void>;
}
