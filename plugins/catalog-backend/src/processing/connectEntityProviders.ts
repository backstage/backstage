/*
 * Copyright 2021 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { entityEnvelopeSchemaValidator } from '@backstage/catalog-model';
import { ProviderDatabase } from '../database/types';
import {
  DeferredEntity,
  EntityProvider,
  EntityProviderConnection,
  EntityProviderRefreshOptions,
  EntityProviderMutation,
} from '@backstage/plugin-catalog-node';
import type { ExtensionPointFactoryContext } from '@backstage/backend-plugin-api';
import { ForwardedError } from '@backstage/errors';

export type EntityProviderEntry = {
  provider: EntityProvider;
  context?: ExtensionPointFactoryContext;
};

class Connection implements EntityProviderConnection {
  readonly validateEntityEnvelope = entityEnvelopeSchemaValidator();
  private readonly config: {
    id: string;
    providerDatabase: ProviderDatabase;
  };

  constructor(config: { id: string; providerDatabase: ProviderDatabase }) {
    this.config = config;
  }

  async applyMutation(mutation: EntityProviderMutation): Promise<void> {
    const db = this.config.providerDatabase;

    if (mutation.type === 'full') {
      this.check(mutation.entities);
    } else {
      this.check(mutation.added);
      this.check(mutation.removed);
    }
    const options = await db.prepareUnprocessedEntities({
      ...mutation,
      sourceKey: this.config.id,
    });
    await db.transaction(tx => db.replaceUnprocessedEntities(tx, options));
  }

  async refresh(options: EntityProviderRefreshOptions): Promise<void> {
    const db = this.config.providerDatabase;

    await db.transaction(async (tx: any) => {
      return db.refreshByRefreshKeys(tx, {
        keys: options.keys,
      });
    });
  }

  private check(items: (DeferredEntity | { entityRef: string })[]) {
    for (const item of items) {
      if (!('entity' in item)) {
        continue;
      }
      try {
        this.validateEntityEnvelope(item.entity);
      } catch (e) {
        throw new TypeError(`Malformed entity envelope, ${e}`);
      }
    }
  }
}

export async function connectEntityProviders(
  db: ProviderDatabase,
  providers: EntityProviderEntry[],
) {
  await Promise.all(
    providers.map(async entry => {
      const { provider, context } = entry;
      const connection = new Connection({
        id: provider.getProviderName(),
        providerDatabase: db,
      });
      try {
        await provider.connect(connection);
      } catch (error: unknown) {
        if (context) {
          context.reportModuleStartupFailure({
            error: new ForwardedError(
              `Failed to connect entity provider '${provider.getProviderName()}'`,
              error,
            ),
          });
          return;
        }
        throw error;
      }
    }),
  );
}
