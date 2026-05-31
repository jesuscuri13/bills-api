import { ExceptionFilter, Catch, ArgumentsHost, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import {
  CategoryNotFoundException,
  CategoryGroupNotFoundException,
  SystemCategoryException,
} from '@modules/categories/domain';
import { InvalidArgumentException } from '@common/domain/exceptions';

@Catch(CategoryNotFoundException, CategoryGroupNotFoundException, SystemCategoryException, InvalidArgumentException)
export class CategoryExceptionFilter implements ExceptionFilter {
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
