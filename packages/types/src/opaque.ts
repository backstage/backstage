/*
 * Copyright 2024 The Backstage Authors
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

/**
 * A helper for creating and reading values with a versioned internal representation.
 *
 * @public
 */
export interface OpaqueType<
  T extends {
    public: { $$type: string };
    versions: { version: string | undefined };
  },
> {
  /**
   * The public type of a value, available as `typeof MyOpaqueType.TPublic`.
   *
   * @remarks
   *
   * This property is only useful for type checking, its runtime value is `undefined`.
   */
  TPublic: T['public'];

  /**
   * The internal type of a value, available as `typeof MyOpaqueType.TInternal`.
   *
   * @remarks
   *
   * This property is only useful for type checking, its runtime value is `undefined`.
   */
  TInternal: T['public'] & T['versions'];

  /** Checks the type identifier regardless of version. */
  isType(value: unknown): value is T['public'];

  /**
   * Returns the same object with its internal type.
   *
   * @throws TypeError if the identifier or version is unsupported.
   */
  toInternal(value: unknown): T['public'] & T['versions'];

  /**
   * Creates an instance of the opaque type, returning the public type.
   *
   * @remarks
   * A factory can specialize the public return type through its return annotation.
   * The factory is responsible for satisfying that specialization.
   *
   * @param version - The version of the instance to create.
   * @param props - The properties to tag with the type and version.
   * @returns The same object with the public type.
   */
  create<
    TVersion extends T['versions']['version'],
    TPublic extends T['public'],
  >(
    version: TVersion,
    props: Omit<T['public'], '$$type'> &
      (T['versions'] extends infer UVersion
        ? UVersion extends { version: TVersion }
          ? Omit<UVersion, 'version'>
          : never
        : never) &
      Object, // & Object to allow for object properties too, e.g. toString()
  ): TPublic;
}

/**
 * Creates a helper for opaque values shared across package versions.
 *
 * @remarks
 * Use the same type identifier in each package that creates or reads the value.
 * Include `undefined` in the supported versions to accept existing values that
 * have a type identifier but no version property. The helper checks the
 * identifier and version only. The caller is responsible for the other fields.
 *
 * @public
 */
export function createOpaqueType<
  T extends {
    public: { $$type: string };
    versions: { version: string | undefined };
  },
>(options: {
  type: T['public']['$$type'];
  versions: Array<T['versions']['version']>;
}): OpaqueType<T> {
  const { type } = options;
  const supportedVersions = new Set(options.versions);

  function isType(value: unknown): value is T['public'] {
    return (
      typeof value === 'object' &&
      value !== null &&
      '$$type' in value &&
      value.$$type === type
    );
  }

  return {
    TPublic: undefined as any,
    TInternal: undefined as any,
    isType,
    toInternal(value) {
      if (!isType(value)) {
        throw new TypeError(
          `Invalid opaque type, expected '${type}', but got '${stringifyUnknown(
            value,
          )}'`,
        );
      }
      const internal = value as T['public'] & T['versions'];
      if (!supportedVersions.has(internal.version)) {
        const versions = Array.from(supportedVersions).map(stringifyVersion);
        if (versions.length > 1) {
          versions[versions.length - 1] = `or ${versions[versions.length - 1]}`;
        }
        const expected =
          versions.length > 2 ? versions.join(', ') : versions.join(' ');
        throw new TypeError(
          `Invalid opaque type instance, got version ${stringifyVersion(
            internal.version,
          )}, expected ${expected}`,
        );
      }

      return internal;
    },

    create(version, props) {
      return Object.assign(props as object, {
        $$type: type,
        ...(version && { version }),
      }) as any;
    },
  };
}

function stringifyUnknown(value: unknown) {
  if (typeof value !== 'object') {
    return `<${typeof value}>`;
  }
  if (value === null) {
    return '<null>';
  }
  if ('$$type' in value) {
    return String(value.$$type);
  }
  return String(value);
}

function stringifyVersion(version: string | undefined) {
  return version ? `'${version}'` : 'undefined';
}
