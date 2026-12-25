import React, { memo } from 'react';

import * as SliderPrimitive from '@radix-ui/react-slider';
import classNames from 'classnames';

import styles from './Slider.module.scss';

export enum Orientation {
  Horizontal = 'horizontal',
  Vertical = 'vertical',
}

export enum Direction {
  ltr = 'ltr',
  rtl = 'rtl',
}

export enum SliderVariant {
  Primary = 'primary',
  Secondary = 'secondary',
}

interface Props {
  label: string;
  name?: string;
  disabled?: boolean;
  orientation?: Orientation;
  direction?: Direction;
  value?: number[];
  defaultValue?: number[];
  min?: number;
  max?: number;
  step?: number;
  minStepsBetweenThumbs?: number;
  onValueChange?: (value: number[]) => void;
  showThumbs?: boolean;
  variant?: SliderVariant;
  withBackground?: boolean;
  className?: string;
  trackClassName?: string;
  rangeClassName?: string;
  thumbClassName?: string;
  trackOverlay?: React.ReactNode;
}

const Slider: React.FC<Props> = ({
  label,
  name,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  minStepsBetweenThumbs = 0,
  direction = Direction.ltr,
  orientation = Orientation.Horizontal,
  disabled = false,
  defaultValue,
  value,
  showThumbs = true,
  variant = SliderVariant.Primary,
  withBackground = false,
  className,
  trackClassName,
  rangeClassName,
  thumbClassName,
  trackOverlay,
}) => {
  const values = value || defaultValue;

  return (
    <SliderPrimitive.Slider
      className={classNames(styles.slider, className)}
      min={min}
      max={max}
      step={step}
      minStepsBetweenThumbs={minStepsBetweenThumbs}
      dir={direction}
      orientation={orientation}
      disabled={disabled}
      aria-label={label}
      {...(defaultValue && { defaultValue })}
      {...(value && { value })}
      {...(onValueChange && { onValueChange })}
      {...(name && { name })}
    >
      <SliderPrimitive.Track
        className={classNames(
          styles.track,
          withBackground && styles.trackBackground,
          trackClassName,
        )}
      >
        {trackOverlay}
        <SliderPrimitive.Range
          className={classNames(
            styles.range,
            {
              [styles.primary]: variant === SliderVariant.Primary,
              [styles.secondary]: variant === SliderVariant.Secondary,
            },
            rangeClassName,
          )}
        />
      </SliderPrimitive.Track>
      {showThumbs &&
        values?.map((...[, index]) => (
          <SliderPrimitive.Thumb className={classNames(styles.thumb, thumbClassName)} key={index} />
        ))}
    </SliderPrimitive.Slider>
  );
};
export default memo(Slider);
