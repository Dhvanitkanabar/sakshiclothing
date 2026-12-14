import { z } from 'zod';
import { ApiError } from './ApiError.js';

/**
 * Escapes special regular expression characters in user-supplied strings.
 */
export function escapeRegex(string) {
  if (typeof string !== 'string') return '';
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Zod schema for validating search queries:
 * - Trims input
 * - Enforces max length of 64 characters
 * - Ensures string type
 */
export const searchParamSchema = z
  .string({ invalid_type_error: 'Search query must be a string' })
  .trim()
  .max(64, 'Search query cannot exceed 64 characters');

/**
 * Validates search query input and returns an escaped RegExp object.
 * Throws ApiError(400) if validation fails.
 */
export function createSafeRegex(rawInput, { exact = false, maxLength = 64 } = {}) {
  if (!rawInput || typeof rawInput !== 'string') return null;

  const validation = z
    .string()
    .trim()
    .max(maxLength, `Query cannot exceed ${maxLength} characters`)
    .safeParse(rawInput);

  if (!validation.success) {
    const errorMsg =
      validation.error.issues?.[0]?.message ||
      validation.error.errors?.[0]?.message ||
      `Query cannot exceed ${maxLength} characters`;
    throw new ApiError(400, errorMsg);
  }

  const cleanString = validation.data;
  if (!cleanString) return null;

  const escaped = escapeRegex(cleanString);
  return new RegExp(exact ? `^${escaped}$` : escaped, 'i');
}
