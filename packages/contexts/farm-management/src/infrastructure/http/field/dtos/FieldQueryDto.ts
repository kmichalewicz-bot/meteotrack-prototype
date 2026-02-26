export interface ListFieldsRequestDto {
  farmId: string;
}

export interface GetFieldDetailRequestDto {
  fieldId: string;
}

export interface DeleteFieldRequestDto {
  fieldId: string;
}

export interface SuccessResponseDto {
  success: true;
}
