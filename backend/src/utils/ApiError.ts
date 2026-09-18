export class ApiError extends Error {
  statusCode: number;
  success: boolean;
  code?:string
  constructor(statusCode: number, message: string, code?:string) {
    super(message);
    this.statusCode = statusCode;
    this.success = false;
    this.code = code;
    Error.captureStackTrace(this, this.constructor);
  }
}