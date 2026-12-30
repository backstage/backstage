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

import {
  Entity,
  entityEnvelopeSchemaValidator,
} from '@backstage/catalog-model';
import {
  PrepareUnprocessedEntitiesOptions,
  ProviderDatabase,
} from '../database/types';
import {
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
    const { providerDatabase: db, id: sourceKey } = this.config;
    let input: PrepareUnprocessedEntitiesOptions;
    if (mutation.type === 'full') {
      const { entities } = mutation;
      for (const item of entities) {
        this.check(item.entity);
      }
      input = { type: 'full', sourceKey, entities };
    } else if (mutation.type === 'delta') {
      const { added, removed } = mutation;
      for (const item of added) {
        this.check(item.entity);
      }
      for (const item of removed) {
        if ('entity' in item && item.entity) {
          this.check(item.entity);
        }
      }
      input = { type: 'delta', sourceKey, added, removed };
    } else {
      throw new TypeError('Unknown entity provider mutation type');
    }
    const options = await db.prepareUnprocessedEntities(input);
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

  private check(entity: Entity) {
    try {
      this.validateEntityEnvelope(entity);
    } catch (e) {
      throw new TypeError(`Malformed entity envelope, ${e}`);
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
