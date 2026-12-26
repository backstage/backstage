---
id: root-lifecycle
title: Root Lifecycle Service
sidebar_label: Root Lifecycle
description: Documentation for the Root Lifecycle service
---

This service is the same as the lifecycle service, but should only be used by the root services. This is also where the implementation for the actual lifecycle hooks are collected and executed, so if you want to override the implementation of how those are processed, you should override this service.

## Configure the service

The following example shows how to override the default root lifecycle service. A custom implementation must provide the hook registration methods from `RootLifecycleService`. The backend also calls `startup()`, `beforeShutdown()`, and `shutdown()` on that implementation, so those methods need to be present as well. The backend itself listens for `SIGTERM`, `SIGINT`, and `beforeExit`.

```ts
import {
  coreServices,
  createServiceFactory,
  LifecycleServiceShutdownHook,
  LifecycleServiceShutdownOptions,
  LifecycleServiceStartupHook,
  LifecycleServiceStartupOptions,
  LoggerService,
  RootLifecycleService,
} from '@backstage/backend-plugin-api';
import { createBackend } from '@backstage/backend-defaults';

class MyCustomLifecycleService implements RootLifecycleService {
  constructor(private readonly logger: LoggerService) {}

  #startupTasks: Array<{
    hook: LifecycleServiceStartupHook;
    options?: LifecycleServiceStartupOptions;
  }> = [];
  #beforeShutdownTasks: Array<() => void | Promise<void>> = [];
  #shutdownTasks: Array<{
    hook: LifecycleServiceShutdownHook;
    options?: LifecycleServiceShutdownOptions;
  }> = [];

  addStartupHook(
    hook: LifecycleServiceStartupHook,
    options?: LifecycleServiceStartupOptions,
  ): void {
    this.#startupTasks.push({ hook, options });
  }

  addBeforeShutdownHook(hook: () => void | Promise<void>): void {
    this.#beforeShutdownTasks.push(hook);
  }

  addShutdownHook(
    hook: LifecycleServiceShutdownHook,
    options?: LifecycleServiceShutdownOptions,
  ): void {
    this.#shutdownTasks.push({ hook, options });
  }

  async startup(): Promise<void> {
    this.logger.info(`Running ${this.#startupTasks.length} startup tasks...`);
    await Promise.all(
      this.#startupTasks.map(async ({ hook, options }) => {
        const logger = options?.logger ?? this.logger;
        try {
          await hook();
          logger.info('Startup hook succeeded');
        } catch (error) {
          logger.error(`Startup hook failed, ${error}`);
        }
      }),
    );
  }

  async beforeShutdown(): Promise<void> {
    this.logger.info(
      `Running ${this.#beforeShutdownTasks.length} before shutdown tasks...`,
    );
    await Promise.all(
      this.#beforeShutdownTasks.map(async hook => {
        try {
          await hook();
        } catch (error) {
          this.logger.error(`Before shutdown hook failed, ${error}`);
        }
      }),
    );
  }

  async shutdown(): Promise<void> {
    this.logger.info(`Running ${this.#shutdownTasks.length} shutdown tasks...`);
    await Promise.all(
      this.#shutdownTasks.map(async ({ hook, options }) => {
        const logger = options?.logger ?? this.logger;
        try {
          await hook();
          logger.info('Shutdown hook succeeded');
        } catch (error) {
          logger.error(`Shutdown hook failed, ${error}`);
        }
      }),
    );
  }
}

const backend = createBackend();

backend.add(
  createServiceFactory({
    service: coreServices.rootLifecycle,
    deps: {
      logger: coreServices.rootLogger,
    },
    async factory({ logger }) {
      return new MyCustomLifecycleService(logger);
    },
  }),
);
```
