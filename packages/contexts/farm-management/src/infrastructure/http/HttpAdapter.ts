/**
 * HTTP Adapter
 *
 * Generic adapter for Cloud Functions that handles:
 * - Authentication
 * - DI Container creation
 * - Error mapping
 * - Request/Response transformation
 */

import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpsError } from 'firebase-functions/v2/https';
import type { DependencyContainer } from 'tsyringe';

import { requireAuth, resolveAccountId, getDb, mapDomainError } from './helpers';
import { createRequestContainer } from '../../composition/container';

export interface HttpAdapterOptions {
  requireAuth?: boolean;
}

export type HandlerFactory<THandler> = (container: DependencyContainer) => THandler;
export type HandlerExecutor<THandler, TResult> = (handler: THandler, data: any, uid: string) => Promise<TResult>;

/**
 * Base HTTP Adapter for Cloud Functions
 *
 * Eliminates boilerplate by handling common concerns:
 * - Auth validation
 * - Container setup
 * - Error handling
 */
export class HttpAdapter {
  /**
   * Execute a command or query with DI container
   *
   * @param request - Firebase callable request
   * @param handlerFactory - Factory function to create handler from container
   * @param executor - Function to execute the handler with request data
   * @param options - Adapter options (auth, etc.)
   */
  static async execute<THandler, TResult>(
    request: CallableRequest,
    handlerFactory: HandlerFactory<THandler>,
    executor: HandlerExecutor<THandler, TResult>,
    options: HttpAdapterOptions = { requireAuth: true },
  ): Promise<TResult> {
    try {
      // Authentication
      const uid = options.requireAuth ? requireAuth(request) : '';
      const accountId = resolveAccountId(request);

      // Setup DI Container
      const db = getDb();
      const container = createRequestContainer(db, accountId);

      // Create handler via factory
      const handler = handlerFactory(container);

      // Execute handler
      const result = await executor(handler, request.data, uid);

      return result;
    } catch (err) {
      mapDomainError(err);
    }
  }

  /**
   * Execute a Command (write operation) - CQRS pattern
   * Use for operations that modify state (create, update, delete)
   */
  static async executeCommand<THandler, TResult>(
    request: CallableRequest,
    handlerFactory: HandlerFactory<THandler>,
    executor: HandlerExecutor<THandler, TResult>,
  ): Promise<TResult> {
    return this.execute(request, handlerFactory, executor, { requireAuth: true });
  }

  /**
   * Execute a Query (read operation) - CQRS pattern
   * Use for operations that only read data without modifications
   */
  static async executeQuery<THandler, TResult>(
    request: CallableRequest,
    handlerFactory: HandlerFactory<THandler>,
    executor: HandlerExecutor<THandler, TResult>,
  ): Promise<TResult> {
    return this.execute(request, handlerFactory, executor, { requireAuth: true });
  }
}
