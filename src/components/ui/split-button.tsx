import * as React from "react"
import { ArrowRightIcon } from "lucide-react"

import { cn } from "cn"

interface SplitButtonColors {
  from: string
  to: string
  foreground: string
  border?: string
}

interface SplitButtonProps extends React.ComponentPropsWithoutRef<"button"> {
  /** Reverse the diagonal seam. */
  inverted?: boolean
  /** Override the default blue palette for both panels. */
  colors?: SplitButtonColors
  /** Override the shared palette for the label panel. */
  labelColors?: SplitButtonColors
  /** Override the shared palette for the icon panel. */
  iconColors?: SplitButtonColors
  icon?: React.ReactNode
  labelClassName?: string
  iconClassName?: string
}

function SplitButtonSurface({
  side,
  inverted,
  customColors,
}: {
  side: "label" | "icon"
  inverted: boolean
  customColors: boolean
}) {
  const surfaceClassName = cn(
    "absolute inset-y-0 rounded-xl border bg-linear-to-b inset-shadow-2xs inset-shadow-white/35 group-active/split:inset-shadow-white/20 group-data-pressed/split:inset-shadow-white/20",
    customColors
      ? side === "label"
        ? "border-(--split-label-border) from-(--split-label-from) to-(--split-label-to)"
        : "border-(--split-icon-border) from-(--split-icon-from) to-(--split-icon-to)"
      : "border-blue-600/70 from-blue-400 to-blue-500",
  )

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10"
    >
      {/* Only crop at the middle: each outer edge keeps its own border and highlight. */}
      <span className="absolute inset-y-0 left-0 w-1/2 overflow-clip">
        <span
          className={cn(
            surfaceClassName,
            "-right-full left-0",
            side === "icon" &&
              (inverted
                ? "origin-top-right skew-x-12"
                : "origin-bottom-right -skew-x-12"),
          )}
        />
      </span>
      <span className="absolute inset-y-0 right-0 w-1/2 overflow-clip">
        <span
          className={cn(
            surfaceClassName,
            "-left-full right-0",
            side === "label" &&
              (inverted
                ? "origin-bottom-left skew-x-12"
                : "origin-top-left -skew-x-12"),
          )}
        />
      </span>
    </span>
  )
}

const SplitButton = React.forwardRef<HTMLButtonElement, SplitButtonProps>(
  (
    {
      children = "Discover our platform",
      inverted = false,
      colors,
      labelColors,
      iconColors,
      icon = <ArrowRightIcon className="size-5 shrink-0" />,
      className,
      labelClassName,
      iconClassName,
      style,
      type = "button",
      disabled,
      onClick,
      onPointerDown,
      onPointerUp,
      onPointerCancel,
      onPointerLeave,
      onBlur,
      ...props
    },
    ref,
  ) => {
    const [activation, setActivation] = React.useState(0)
    const [pressed, setPressed] = React.useState(false)
    const labelPalette = labelColors ?? colors
    const iconPalette = iconColors ?? colors

    const handleClick: React.MouseEventHandler<HTMLButtonElement> = (event) => {
      onClick?.(event)
      if (!event.defaultPrevented) setActivation((value) => value + 1)
    }

    return (
      <button
        {...props}
        ref={ref}
        type={type}
        disabled={disabled}
        onClick={handleClick}
        onPointerDown={(event) => {
          onPointerDown?.(event)
          if (!event.defaultPrevented && event.isPrimary && event.button === 0) {
            setPressed(true)
          }
        }}
        onPointerUp={(event) => {
          setPressed(false)
          onPointerUp?.(event)
        }}
        onPointerCancel={(event) => {
          setPressed(false)
          onPointerCancel?.(event)
        }}
        onPointerLeave={(event) => {
          setPressed(false)
          onPointerLeave?.(event)
        }}
        onBlur={(event) => {
          setPressed(false)
          onBlur?.(event)
        }}
        data-slot="split-button"
        data-inverted={inverted}
        data-pressed={pressed && !disabled ? "" : undefined}
        className={cn(
          "group/split inline-flex h-13 max-w-full cursor-pointer touch-manipulation items-stretch rounded-xl p-0 text-sm font-medium drop-shadow-sm outline-none select-none hover:brightness-105 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background active:brightness-95 active:drop-shadow-xs disabled:pointer-events-none disabled:opacity-50 motion-safe:transition motion-safe:duration-200 motion-safe:ease-out motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-px motion-safe:active:scale-98",
          "data-pressed:brightness-95 data-pressed:drop-shadow-xs motion-safe:data-pressed:translate-y-px motion-safe:data-pressed:scale-98",
          !labelPalette && !iconPalette && "drop-shadow-blue-500/20",
          className,
        )}
        style={
          {
            ...(labelPalette && {
              "--split-label-from": labelPalette.from,
              "--split-label-to": labelPalette.to,
              "--split-label-foreground": labelPalette.foreground,
              "--split-label-border":
                labelPalette.border ??
                `color-mix(in oklab, ${labelPalette.to}, ${labelPalette.foreground} 20%)`,
            }),
            ...(iconPalette && {
              "--split-icon-from": iconPalette.from,
              "--split-icon-to": iconPalette.to,
              "--split-icon-foreground": iconPalette.foreground,
              "--split-icon-border":
                iconPalette.border ??
                `color-mix(in oklab, ${iconPalette.to}, ${iconPalette.foreground} 20%)`,
            }),
            ...style,
          }
        }
      >
        <span
          data-slot="split-button-label"
          className={cn(
            "relative isolate flex min-w-0 flex-1 items-center justify-center rounded-xl pl-5 pr-6.5",
            labelPalette ? "text-(--split-label-foreground)" : "text-white",
            labelClassName,
          )}
        >
          <SplitButtonSurface
            side="label"
            inverted={inverted}
            customColors={Boolean(labelPalette)}
          />
          <span>{children}</span>
        </span>
        <span
          aria-hidden="true"
          data-slot="split-button-icon"
          className={cn(
            "relative isolate -ml-1.5 flex aspect-square h-full shrink-0 items-center justify-center rounded-xl motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out motion-safe:group-hover/split:translate-x-1 motion-safe:group-focus-visible/split:translate-x-1 motion-safe:group-active/split:translate-x-0.5 motion-safe:group-active/split:rotate-3",
            "motion-safe:group-data-pressed/split:translate-x-0.5 motion-safe:group-data-pressed/split:rotate-3",
            iconPalette ? "text-(--split-icon-foreground)" : "text-white",
            iconClassName,
          )}
        >
          <SplitButtonSurface
            side="icon"
            inverted={inverted}
            customColors={Boolean(iconPalette)}
          />
          <span
            key={activation}
            data-slot="split-button-icon-feedback"
            className={cn(
              "inline-grid overflow-clip",
              activation > 0 &&
                "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-left-2 motion-safe:duration-200",
            )}
          >
            <span className="col-start-1 row-start-1 inline-flex motion-safe:transition motion-safe:duration-200 motion-safe:ease-out motion-safe:group-hover/split:translate-x-6 motion-safe:group-hover/split:opacity-0 motion-safe:group-focus-visible/split:translate-x-6 motion-safe:group-focus-visible/split:opacity-0">
              {icon}
            </span>
            <span className="col-start-1 row-start-1 inline-flex -translate-x-6 opacity-0 motion-safe:transition motion-safe:duration-200 motion-safe:ease-out motion-safe:group-hover/split:translate-x-0 motion-safe:group-hover/split:opacity-100 motion-safe:group-focus-visible/split:translate-x-0 motion-safe:group-focus-visible/split:opacity-100">
              {icon}
            </span>
          </span>
        </span>
      </button>
    )
  },
)

SplitButton.displayName = "SplitButton"

export { SplitButton }
export type { SplitButtonColors, SplitButtonProps }