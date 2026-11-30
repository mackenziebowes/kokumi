import { Dashboard } from "@/components/dashboard.tsx"
import { TooltipProvider } from "@/components/ui/tooltip"

export default function App() {
  return (
    <TooltipProvider>
      <Dashboard />
    </TooltipProvider>
  )
}
