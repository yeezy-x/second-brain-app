export class ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  requestId?:string

  constructor(data: T, message?: string, requestId?: any) {
    this.success = true;
    this.data = data;
    this.message = message;
    this.requestId = this.requestId;
  }
}