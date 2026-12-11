import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { Icon } from '@/components/ui/icon';

interface FieldShellProps {
  id: string;
  label: string;
  support?: string;
  float?: boolean;
  className?: string;
  trailing?: ReactNode;
  children: ReactNode;
}

function FieldShell({ id, label, support, float, className = '', trailing, children }: FieldShellProps) {
  return (
    <div className={className}>
      <div className="field">
        {children}
        <label htmlFor={id} className="field-label" data-float={float ? 'true' : undefined}>
          {label}
        </label>
        {trailing && <span className="field-trailing">{trailing}</span>}
      </div>
      {support && (
        <p id={`${id}-support`} className="field-support">
          {support}
        </p>
      )}
    </div>
  );
}

type Common = { id: string; label: string; support?: string; className?: string };

/** MD3 outlined text field. The label floats into the outline once there is a value. */
export function TextField({ id, label, support, className, ...rest }: Common & InputHTMLAttributes<HTMLInputElement>) {
  // Date and number inputs always show their own content, so the label stays up.
  const float = rest.type === 'date' || rest.type === 'number';
  return (
    <FieldShell id={id} label={label} support={support} float={float} className={className}>
      <input
        id={id}
        placeholder=" "
        aria-describedby={support ? `${id}-support` : undefined}
        className="field-input"
        {...rest}
      />
    </FieldShell>
  );
}

export function TextArea({ id, label, support, className, ...rest }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <FieldShell id={id} label={label} support={support} className={className}>
      <textarea
        id={id}
        placeholder=" "
        aria-describedby={support ? `${id}-support` : undefined}
        className="field-input"
        {...rest}
      />
    </FieldShell>
  );
}

export function SelectField({
  id,
  label,
  support,
  className,
  children,
  ...rest
}: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <FieldShell
      id={id}
      label={label}
      support={support}
      float
      className={className}
      trailing={<Icon name="arrow_drop_down" />}
    >
      <select id={id} aria-describedby={support ? `${id}-support` : undefined} className="field-input" {...rest}>
        {children}
      </select>
    </FieldShell>
  );
}
