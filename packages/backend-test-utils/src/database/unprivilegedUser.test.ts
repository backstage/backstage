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

import { createMockDirectory } from '../filesystem';
import { findUnprivilegedUser } from './unprivilegedUser';

describe('findUnprivilegedUser', () => {
  const dir = createMockDirectory();

  it('prefers postgres, falls back to nobody, and never returns root', () => {
    dir.setContent({
      both:
        'root:x:0:0:root:/root:/bin/sh\n' +
        'nobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin\n' +
        'postgres:x:999:999::/var/lib/postgresql:/bin/sh\n',
      nobody:
        'root:x:0:0:root:/root:/bin/sh\n' +
        'nobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin\n',
      rootAlias: 'postgres:x:0:0::/root:/bin/sh\n',
      none: 'root:x:0:0:root:/root:/bin/sh\n',
    });

    expect(findUnprivilegedUser(dir.resolve('both'))).toEqual({
      name: 'postgres',
      uid: 999,
      gid: 999,
    });
    expect(findUnprivilegedUser(dir.resolve('nobody'))).toEqual({
      name: 'nobody',
      uid: 65534,
      gid: 65534,
    });
    expect(findUnprivilegedUser(dir.resolve('rootAlias'))).toBeUndefined();
    expect(findUnprivilegedUser(dir.resolve('none'))).toBeUndefined();
    expect(findUnprivilegedUser(dir.resolve('missing'))).toBeUndefined();
  });
});
