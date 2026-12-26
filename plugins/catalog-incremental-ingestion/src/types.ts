/*
 * Copyright 2026 The Backstage Authors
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
/** @public */
export type IncrementalIngestionHealth =
  | { healthy: true }
  | { healthy: false; duplicateIngestions: string[] };

/** @public */
export type IncrementalIngestionProviderStatus = {
  current_action: string;
  next_action_at?: string;
};

/** @public */
export type IncrementalIngestionProvider = {
  success: boolean;
  status: IncrementalIngestionProviderStatus;
  last_error?: string | null;
};

/** @public */
export type IncrementalIngestionMark = {
  id: string;
  sequence: number;
  ingestion_id: string;
  cursor: unknown;
  created_at: string;
};

/** @public */
export type IncrementalIngestionMarks =
  | { kind: 'records'; records: IncrementalIngestionMark[] }
  | { kind: 'message'; message: string };

/**
 * API for reading incremental ingestion health, providers, and marks.
 *
 * @public
 */
export interface CatalogIncrementalIngestionApi {
  getHealth(): Promise<IncrementalIngestionHealth>;
  listProviders(): Promise<string[]>;
  getProvider(name: string): Promise<IncrementalIngestionProvider>;
  getMarks(name: string): Promise<IncrementalIngestionMarks>;
}
