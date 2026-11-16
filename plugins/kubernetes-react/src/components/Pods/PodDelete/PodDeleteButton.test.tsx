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

import { renderInTestApp } from '@backstage/test-utils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PodDeleteButton } from './PodDeleteButton';
import { usePodDelete } from './usePodDelete';

jest.mock('./usePodDelete');

describe('PodDeleteButton', () => {
  it('can be used again after a failed delete', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const deletePod = jest
      .fn()
      .mockRejectedValueOnce(new Error('NOPE'))
      .mockReturnValueOnce(new Promise(() => {}));
    (usePodDelete as jest.Mock).mockReturnValue(deletePod);

    await renderInTestApp(
      <PodDeleteButton
        podScope={{
          podName: 'some-pod',
          podNamespace: 'some-namespace',
          cluster: { name: 'some-cluster' },
        }}
      />,
    );

    const button = screen.getByRole('button', { name: /delete/i });
    await userEvent.click(button);
    expect(
      await screen.findByText(/Could not delete the pod/),
    ).toBeInTheDocument();

    await userEvent.click(button);
    expect(deletePod).toHaveBeenCalledTimes(2);
    expect(
      screen.queryByText(/Could not delete the pod/),
    ).not.toBeInTheDocument();
  });
});
