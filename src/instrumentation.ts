import type { Instrumentation } from 'next';
import { notifyServerError } from '@/lib/notify';

/**
 * Every error the Next.js server catches (pages, route handlers, proxy) goes to
 * Telegram. Errors handled in code don't get here: database failures report
 * themselves from data.ts.
 *
 * Only the route pattern is sent, not the address or headers: those may carry
 * personal data.
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  await notifyServerError(`${request.method} ${context.routePath}`, error);
};
