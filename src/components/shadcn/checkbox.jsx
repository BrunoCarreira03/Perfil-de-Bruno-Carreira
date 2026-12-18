import * as React from "react"
import { cn } from "../../lib/utils"

const Checkbox = React.forwardRef(({ checked, onCheckedChange, className, ...props }, ref) => (
  <input
    checked={checked}
    className={cn("shadcn-checkbox", className)}
    onChange={(event) => onCheckedChange(event.target.checked)}
    ref={ref}
    type="checkbox"
    {...props}
  />
))
Checkbox.displayName = "Checkbox"

export { Checkbox }
