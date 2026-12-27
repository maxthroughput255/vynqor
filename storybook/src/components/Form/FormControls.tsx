import React, { useEffect, useId, useRef } from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';

export type ControlSize = 'sm' | 'md' | 'lg';
export type ValidationState = 'valid' | 'invalid';

export interface TextFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** Field label */
  label: string;
  /** Helper text displayed below the control */
  helperText?: string;
  /** Bootstrap 6 validation state */
  validationState?: ValidationState;
  /** Feedback message shown when validationState is set */
  feedback?: string;
  /** Input size scale */
  controlSize?: ControlSize;
  /** Optional forwarded ref to the underlying input */
  ref?: React.Ref<HTMLInputElement>;
}

export const TextField: React.FC<TextFieldProps> = ({
  label,
  helperText,
  validationState,
  feedback,
  controlSize = 'md',
  id,
  className,
  ref,
  ...props
}) => {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <div className={cn('form-field', className)}>
      <label className="form-label fw-medium" htmlFor={inputId}>
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        className={cn(
          'form-control',
          controlSize !== 'md' && `form-control-${controlSize}`,
          validationState === 'valid' && 'is-valid',
          validationState === 'invalid' && 'is-invalid'
        )}
        aria-invalid={validationState === 'invalid' || undefined}
        {...props}
      />
      {feedback && validationState && (
        <div className={`${validationState}-feedback`}>{feedback}</div>
      )}
      {helperText && !feedback && <div className="form-text">{helperText}</div>}
    </div>
  );
};

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectFieldProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  label: string;
  options: SelectOption[];
  helperText?: string;
  validationState?: ValidationState;
  feedback?: string;
  controlSize?: ControlSize;
}

export const SelectField: React.FC<SelectFieldProps> = ({
  label,
  options,
  helperText,
  validationState,
  feedback,
  controlSize = 'md',
  id,
  className,
  ...props
}) => {
  const autoId = useId();
  const selectId = id ?? autoId;

  return (
    <div className={cn('form-field', className)}>
      <label className="form-label fw-medium" htmlFor={selectId}>
        {label}
      </label>
      <select
        id={selectId}
        className={cn(
          'form-control',
          controlSize !== 'md' && `form-control-${controlSize}`,
          validationState === 'valid' && 'is-valid',
          validationState === 'invalid' && 'is-invalid'
        )}
        aria-invalid={validationState === 'invalid' || undefined}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </select>
      {feedback && validationState && (
        <div className={`${validationState}-feedback`}>{feedback}</div>
      )}
      {helperText && !feedback && <div className="form-text">{helperText}</div>}
    </div>
  );
};

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'> {
  label: string;
  description?: string;
  controlSize?: ControlSize;
  tone?: ThemeTone;
  indeterminate?: boolean;
}

export const Checkbox: React.FC<CheckboxProps> = ({
  label,
  description,
  controlSize = 'md',
  tone = 'primary',
  indeterminate = false,
  id,
  className,
  ...props
}) => {
  const autoId = useId();
  const inputId = id ?? autoId;
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <div className={cn('form-field', className)}>
      <input
        ref={inputRef}
        id={inputId}
        type="checkbox"
        className={cn(
          'check',
          `theme-${tone}`,
          controlSize !== 'md' && `check-${controlSize}`
        )}
        {...props}
      />
      <div className="form-field-content">
        <label className="form-label fw-medium" htmlFor={inputId}>
          {label}
        </label>
        {description && <div className="form-text mt-0">{description}</div>}
      </div>
    </div>
  );
};

export interface SwitchProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'> {
  label: string;
  description?: string;
  controlSize?: ControlSize;
  tone?: ThemeTone;
}

export const Switch: React.FC<SwitchProps> = ({
  label,
  description,
  controlSize = 'md',
  tone = 'primary',
  id,
  className,
  ...props
}) => {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <div className={cn('form-field', className)}>
      <div
        className={cn(
          'switch',
          `theme-${tone}`,
          controlSize !== 'md' && `switch-${controlSize}`
        )}
      >
        <input id={inputId} type="checkbox" role="switch" {...props} />
      </div>
      <div className="form-field-content">
        <label className="form-label fw-medium" htmlFor={inputId}>
          {label}
        </label>
        {description && <div className="form-text mt-0">{description}</div>}
      </div>
    </div>
  );
};

export interface RadioOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps {
  name: string;
  legend?: string;
  options: RadioOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  controlSize?: ControlSize;
  tone?: ThemeTone;
  className?: string;
}

export const RadioGroup: React.FC<RadioGroupProps> = ({
  name,
  legend,
  options,
  value,
  defaultValue,
  onChange,
  controlSize = 'md',
  tone = 'primary',
  className,
}) => {
  const groupId = useId();

  return (
    <fieldset className={cn('form-group', className)}>
      {legend && <legend className="fs-6 fw-semibold mb-1">{legend}</legend>}
      {options.map((opt, idx) => {
        const optionId = `${groupId}-${idx}`;
        return (
          <div key={opt.value} className="form-field">
            <input
              id={optionId}
              type="radio"
              name={name}
              value={opt.value}
              checked={value !== undefined ? value === opt.value : undefined}
              defaultChecked={value === undefined ? defaultValue === opt.value : undefined}
              disabled={opt.disabled}
              onChange={() => onChange?.(opt.value)}
              className={cn(
                'radio',
                `theme-${tone}`,
                controlSize !== 'md' && `radio-${controlSize}`
              )}
            />
            <div className="form-field-content">
              <label className="form-label fw-medium" htmlFor={optionId}>
                {opt.label}
              </label>
              {opt.description && <div className="form-text mt-0">{opt.description}</div>}
            </div>
          </div>
        );
      })}
    </fieldset>
  );
};
