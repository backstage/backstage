/*
 * Copyright 2022 The Backstage Authors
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
import MuiStepper from '@material-ui/core/Stepper';
import MuiStep from '@material-ui/core/Step';
import MuiStepButton from '@material-ui/core/StepButton';
import MuiStepLabel from '@material-ui/core/StepLabel';
import { StepIconProps } from '@material-ui/core/StepIcon';
import Box from '@material-ui/core/Box';
import Paper from '@material-ui/core/Paper';
import Typography from '@material-ui/core/Typography';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { TaskStep } from '@backstage/plugin-scaffolder-common';
import { StepIcon } from './StepIcon';
import { StepTime } from './StepTime';
import { TaskBorder } from './TaskBorder';
import { ScaffolderStep } from '@backstage/plugin-scaffolder-react';
import { scaffolderReactTranslationRef } from '../../../translation';

/**
 * Props for the TaskSteps component
 *
 * @alpha
 */
export interface TaskStepsProps {
  steps: (TaskStep & ScaffolderStep)[];
  activeStep?: number;
  isComplete?: boolean;
  isError?: boolean;
}

/**
 * The visual stepper of the task event stream. Cancelled steps have a distinct icon from unstarted and skipped steps.
 *
 * @alpha
 */
export const TaskSteps = (props: TaskStepsProps) => {
  const { t } = useTranslationRef(scaffolderReactTranslationRef);
  return (
    <Paper style={{ position: 'relative', overflow: 'hidden' }}>
      <TaskBorder
        isComplete={props.isComplete ?? false}
        isError={props.isError ?? false}
        isPaused={props.steps.some(step => step.status === 'waiting')}
      />
      <Box padding={2}>
        <MuiStepper
          activeStep={props.activeStep}
          alternativeLabel
          variant="elevation"
          style={{ overflowX: 'auto' }}
        >
          {props.steps.map(step => {
            const isCompleted = step.status === 'completed';
            const isFailed = step.status === 'failed';
            const isActive = step.status === 'processing';
            const isSkipped = step.status === 'skipped';
            const isWaiting = step.status === 'waiting';
            const stepIconProps: Partial<
              StepIconProps & {
                skipped: boolean;
                cancelled: boolean;
                waiting: boolean;
              }
            > = {
              completed: isCompleted,
              error: isFailed,
              active: isActive,
              skipped: isSkipped,
              cancelled: step.status === 'cancelled',
              waiting: isWaiting,
            };

            return (
              <MuiStep key={step.id}>
                <MuiStepButton>
                  <MuiStepLabel
                    StepIconProps={stepIconProps}
                    StepIconComponent={StepIcon}
                    data-testid="step-label"
                  >
                    <Box>{step.name}</Box>
                    {isWaiting && (
                      <Typography variant="caption" display="block">
                        {t('taskSteps.waitingLabel')}
                      </Typography>
                    )}
                    {!isSkipped && !isWaiting && <StepTime step={step} />}
                  </MuiStepLabel>
                </MuiStepButton>
              </MuiStep>
            );
          })}
        </MuiStepper>
      </Box>
    </Paper>
  );
};
