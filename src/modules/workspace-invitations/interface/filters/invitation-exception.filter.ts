import { ExceptionFilter, Catch, ArgumentsHost, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import {
  InvitationNotFoundException,
  InvitationExpiredException,
  AlreadyMemberException,
  InvitationAlreadyPendingException,
  MemberLimitExceededException,
  InvitationsNotAllowedException,
} from '@modules/workspace-invitations/domain';

@Catch(
  InvitationNotFoundException,
  InvitationExpiredException,
  AlreadyMemberException,
  InvitationAlreadyPendingException,
  MemberLimitExceededException,
  InvitationsNotAllowedException,
)
export class InvitationExceptionFilter implements ExceptionFilter {
  catch(exception: Error, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    response.status(HttpStatus.BAD_REQUEST).json({
      statusCode: HttpStatus.BAD_REQUEST,
      message: exception.message,
      timestamp: new Date().toISOString(),
    });
  }
}
