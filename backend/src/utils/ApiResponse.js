export class ApiResponse {
  constructor(statusCode, data, message = 'Succès') {
    this.statusCode = statusCode;
    this.data = data;
    this.message = message;
    this.success = statusCode >= 200 && statusCode < 400;
  }
}

export const ok = (res, data, message = 'Succès', statusCode = 200) =>
  res.status(statusCode).json(new ApiResponse(statusCode, data, message));

export const created = (res, data, message = 'Créé avec succès') =>
  ok(res, data, message, 201);