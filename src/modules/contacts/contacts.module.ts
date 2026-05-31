import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { APP_FILTER } from '@nestjs/core';
import { WorkspacesModule } from '@modules/workspaces/workspaces.module';
import { CommonModule } from '@common/common.module';
import { ContactsController } from './interface';
import {
  CreateContactHandler,
  UpdateContactHandler,
  ArchiveContactHandler,
  GetContactsHandler,
  GetContactHandler,
} from './application';
import { ContactRepositoryImpl } from './infrastructure';
import { ContactExceptionFilter } from './interface/filters/contact-exception.filter';

const commandHandlers = [CreateContactHandler, UpdateContactHandler, ArchiveContactHandler];
const queryHandlers = [GetContactsHandler, GetContactHandler];

@Module({
  imports: [CqrsModule, CommonModule, WorkspacesModule],
  controllers: [ContactsController],
  providers: [
    ...commandHandlers,
    ...queryHandlers,
    {
      provide: 'IContactRepository',
      useClass: ContactRepositoryImpl,
    },
    {
      provide: APP_FILTER,
      useClass: ContactExceptionFilter,
    },
  ],
  exports: ['IContactRepository'],
})
export class ContactsModule {}
