import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { ApiErrorCode, ApiErrorResponse } from '@/types/media';

export function jsonOk<T>(data: T, init?: ResponseInit): NextResponse<T> {
  return NextResponse.json<T>(data, init);
}

export function jsonError(
  status: number,
  code: ApiErrorCode,
  message: string,
  details?: Record<string, string[]>,
): NextResponse<ApiErrorResponse> {
  const payload: ApiErrorResponse = {
    error: {
      code,
      message,
      ...(details && Object.keys(details).length > 0 ? { details } : {}),
    },
  };

  return NextResponse.json<ApiErrorResponse>(payload, { status });
}

export function formatZodError(error: z.ZodError): Record<string, string[]> {
  const flattened = z.flattenError(error);
  const details: Record<string, string[]> = {};

  if (flattened.formErrors.length > 0) {
    details._form = [...flattened.formErrors];
  }

  const fieldErrors: Record<string, readonly string[] | undefined> =
    flattened.fieldErrors;

  for (const [field, messages] of Object.entries(fieldErrors)) {
    if (messages && messages.length > 0) {
      details[field] = [...messages];
    }
  }

  return details;
}
