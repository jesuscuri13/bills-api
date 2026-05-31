import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import {
  WorkspaceNotFoundException,
  InvalidWorkspaceRoleException,
  MaxWorkspacesExceededException,
} from '@modules/workspaces/domain/exceptions';

@Catch(WorkspaceNotFoundException, InvalidWorkspaceRoleException, MaxWorkspacesExceededException)
export class WorkspaceExceptionFilter implements ExceptionFilter {
  catch(exception: Error, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = exception.message;

    if (exception instanceof WorkspaceNotFoundException) {
      status = HttpStatus.NOT_FOUND;
    } else if (exception instanceof InvalidWorkspaceRoleException) {
      status = HttpStatus.BAD_REQUEST;
    } else if (exception instanceof MaxWorkspacesExceededException) {
      status = HttpStatus.BAD_REQUEST;
    }

    response.status(status).json({
      statusCode: status,
      message,
      timestamp: new Date().toISOString(),
    });
  }
}
