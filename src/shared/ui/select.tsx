import {
  Root,
  Trigger,
  Value,
  Icon,
  Portal,
  Content,
  Viewport,
  Item,
  ItemText,
  ItemIndicator,
} from '@radix-ui/react-select';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '@/shared/lib/utils';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  id?: string;
  label?: string;
  placeholder?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  options: SelectOption[];
  error?: string;
  disabled?: boolean;
  required?: boolean;
}

export function Select({
  id,
  label,
  placeholder = 'Seleccionar...',
  value,
  onValueChange,
  options,
  error,
  disabled,
  required,
}: SelectProps) {
  const selectId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={selectId} className="text-sm font-medium text-[hsl(185,15%,55%)]">
          {label}
          {required && (
            <span className="text-rose-400 ml-1" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <Root value={value} onValueChange={onValueChange} disabled={disabled}>
        <Trigger
          id={selectId}
          aria-invalid={error ? 'true' : 'false'}
          className={cn(
            'flex h-10 w-full items-center justify-between rounded-lg px-3 text-sm',
            'bg-[hsl(192,22%,9%)] border text-[hsl(180,20%,90%)] transition-colors',
            'focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/30',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            'data-[placeholder]:text-[hsl(190,12%,38%)]',
            error ? 'border-rose-500' : 'border-[hsl(190,20%,16%)] hover:border-[hsl(190,20%,22%)]'
          )}
        >
          <Value placeholder={placeholder} />
          <Icon asChild>
            <ChevronDown size={16} strokeWidth={1.5} className="text-[hsl(190,12%,40%)] flex-shrink-0" />
          </Icon>
        </Trigger>
        <Portal>
          <Content
            className="z-50 min-w-[8rem] overflow-hidden rounded-lg bg-[hsl(192,22%,11%)] border border-[hsl(190,20%,16%)] shadow-xl shadow-[hsl(192,30%,2%)]/50 animate-fade-in"
            position="popper"
            sideOffset={4}
          >
            <Viewport className="p-1">
              {options.map((option) => (
                <Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  className={cn(
                    'relative flex cursor-pointer select-none items-center rounded-md px-3 py-2 text-sm outline-none',
                    'text-[hsl(180,20%,85%)] hover:bg-[hsl(192,22%,15%)] focus:bg-[hsl(192,22%,15%)]',
                    'data-[disabled]:opacity-50 data-[disabled]:pointer-events-none',
                    'data-[state=checked]:text-teal-400'
                  )}
                >
                  <ItemText>{option.label}</ItemText>
                  <ItemIndicator className="absolute right-2">
                    <Check size={14} strokeWidth={1.5} />
                  </ItemIndicator>
                </Item>
              ))}
            </Viewport>
          </Content>
        </Portal>
      </Root>
      {error && (
        <p role="alert" className="text-xs text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}
