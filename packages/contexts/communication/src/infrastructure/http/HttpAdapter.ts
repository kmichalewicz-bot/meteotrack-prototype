import type { CallableRequest } from 'firebase-functions/v2/https';
import type { DependencyContainer } from 'tsyringe';

import { requireStaffComm, getDb, mapCommError } from './helpers';
import { createRequestContainer } from '../../composition/container';

export type HandlerFactory<THandler> = (container: DependencyContainer) => THandler;
export type HandlerExecutor<THandler, TResult> = (
  handler: THandler,
  data: unknown,
  uid: string,
) => Promise<TResult>;

export class HttpAdapter {
  static async executeCommand<THandler, TResult>(
    request: CallableRequest,
    handlerFactory: HandlerFactory<THandler>,
    executor: HandlerExecutor<THandler, TResult>,
  ): Promise<TResult> {
    try {
      const uid = requireStaffComm(request) as string;
      const db = getDb();
      const container = createRequestContainer(db);
      const handler = handlerFactory(container);
      return await executor(handler, request.data, uid);
    } catch (err) {
      mapCommError(err);
    }
  }

  static async executeQuery<THandler, TResult>(
    request: CallableRequest,
    handlerFactory: HandlerFactory<THandler>,
    executor: HandlerExecutor<THandler, TResult>,
  ): Promise<TResult> {
    return this.executeCommand(request, handlerFactory, executor);
  }
}
