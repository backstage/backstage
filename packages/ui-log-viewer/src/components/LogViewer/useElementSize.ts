/*
 * Copyright 2027 The Backstage Authors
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

import { type RefObject, useEffect, useLayoutEffect, useState } from 'react';

// React warns about layout effects when rendering on the server
const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/** Returns the size of an element, or undefined until it has one. */
export function useElementSize(ref: RefObject<HTMLElement>) {
  const [size, setSize] = useState<{ height: number; width: number }>();

  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    if (!element) {
      return undefined;
    }
    const measure = () => {
      // Unlike getBoundingClientRect, these ignore transforms, such as the scale
      // of a dialog that is opening
      const { offsetHeight: height, offsetWidth: width } = element;
      // Both are 0 while the element is hidden
      if (height || width) {
        setSize(previous =>
          previous?.height === height && previous.width === width
            ? previous
            : { height, width },
        );
      }
    };
    measure();
    // Not available in some environments, such as Jest with jsdom
    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return size;
}
