import { Response } from 'express';
import { ApiResponse, PaginationMeta } from '../interfaces/common.interface';

export const sendSuccess = <T>(
  res: Response,
  data: T,
  msg = 'Ok',
  code = 200,
): Response<ApiResponse<T>> => {
  return res.status(code).json({
    msg,
    code,
    data,
  });
};

export const sendPaginated = <T>(
  res: Response,
  data: T[],
  meta: PaginationMeta,
  msg = 'Ok',
  code = 200,
): Response<ApiResponse<T[]>> => {
  return res.status(code).json({
    msg,
    code,
    data,
    meta,
  });
};

export const sendError = (
  res: Response,
  msg: string,
  code = 500,
): Response<ApiResponse<null>> => {
  return res.status(code).json({
    msg,
    code,
    data: null,
  });
};
