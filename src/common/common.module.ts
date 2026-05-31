import { Global, Module } from '@nestjs/common';
import { PrismaService } from './infrastructure/prisma/prisma.service';
import { LocalStorageService } from './storage/local-storage.service';

@Global()
@Module({
  providers: [
    PrismaService,
    { provide: 'IStorageService', useClass: LocalStorageService },
  ],
  exports: [
    PrismaService,
    'IStorageService',
  ],
})
export class CommonModule {}
