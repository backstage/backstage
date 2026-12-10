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

import { OpaqueFormField } from '@internal/scaffolder';
import { FieldValidation } from '@rjsf/utils';
import { validateMultiEntityPickerValidation } from '../../components/fields/MultiEntityPicker';
import { MultiEntityPicker } from './MultiEntityPicker';

describe('MultiEntityPicker form field', () => {
  it('should use the entity ref validator', () => {
    expect(OpaqueFormField.toInternal(MultiEntityPicker).validation).toBe(
      validateMultiEntityPickerValidation,
    );
  });

  it('should fail on a invalid ref', async () => {
    const { validation } = OpaqueFormField.toInternal(MultiEntityPicker);
    const fieldValidation = {
      addError: jest.fn(),
    } as unknown as FieldValidation;

    await validation?.(
      ['component:default/valid-component', 'bad'],
      fieldValidation,
      { apiHolder: { get: jest.fn() }, formData: {}, schema: {} },
    );

    expect(fieldValidation.addError).toHaveBeenCalledTimes(1);
    expect(fieldValidation.addError).toHaveBeenCalledWith(
      'bad is not a valid entity ref',
    );
  });
});
