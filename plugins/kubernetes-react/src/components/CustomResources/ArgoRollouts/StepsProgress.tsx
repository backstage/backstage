/*
 * Copyright 2020 The Backstage Authors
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

import { ReactNode } from 'react';
import { VisuallyHidden } from '@backstage/ui';
import { RiCheckLine } from '@remixicon/react';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { kubernetesReactTranslationRef } from '../../../translation';
import {
  ArgoRolloutCanaryStep,
  SetWeightStep,
  PauseStep,
  AnalysisStep,
} from './types';
import styles from './StepsProgress.module.css';

interface StepsProgressProps {
  currentStepIndex: number;
  aborted: boolean;
  steps: ArgoRolloutCanaryStep[];
  children?: ReactNode;
}

const isSetWeightStep = (step: ArgoRolloutCanaryStep): step is SetWeightStep =>
  step.hasOwnProperty('setWeight');

const isPauseStep = (step: ArgoRolloutCanaryStep): step is PauseStep =>
  step.hasOwnProperty('pause');

const isAnalysisStep = (step: ArgoRolloutCanaryStep): step is AnalysisStep =>
  step.hasOwnProperty('analysis');

const createLabelForStep = (step: ArgoRolloutCanaryStep): ReactNode => {
  if (isSetWeightStep(step)) {
    return `setWeight ${step.setWeight}%`;
  } else if (isPauseStep(step)) {
    return step.pause.duration === undefined
      ? 'infinite pause'
      : `pause for ${step.pause.duration}`;
  } else if (isAnalysisStep(step)) {
    return (
      <>
        <div>analysis templates:</div>
        {step.analysis.templates.map((t, i) => (
          <div key={i}>{`${t.templateName}${
            t.clusterScope ? ' (cluster scoped)' : ''
          }`}</div>
        ))}
      </>
    );
  }
  return 'unknown step';
};

export const StepsProgress = ({
  currentStepIndex,
  aborted,
  steps,
}: StepsProgressProps) => {
  const { t } = useTranslationRef(kubernetesReactTranslationRef);
  const promoted = currentStepIndex >= steps.length;
  const labels = [...steps.map(createLabelForStep), 'Canary promoted'];

  return (
    <ol className={styles.steps}>
      {labels.map((label, i) => {
        // An aborted rollout has no current step, and none that are done
        const isCompleted = !aborted && (promoted || i < currentStepIndex);
        const isActive = !aborted && !promoted && i === currentStepIndex;
        let state = '';
        if (isCompleted) {
          state = styles.completed;
        } else if (isActive) {
          state = styles.active;
        }
        return (
          <li
            key={i}
            className={`${styles.step} ${state}`}
            aria-current={isActive ? 'step' : undefined}
          >
            <div className={styles.marker}>
              {isCompleted ? (
                <>
                  <RiCheckLine size={16} aria-hidden />
                  <VisuallyHidden>{t('rolloutSteps.completed')}</VisuallyHidden>
                </>
              ) : (
                i + 1
              )}
            </div>
            {label}
          </li>
        );
      })}
    </ol>
  );
};
