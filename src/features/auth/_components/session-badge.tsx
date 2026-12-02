import { useEffect } from "react"
import { KeyRoundIcon, WalletIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useSessionStore } from "@/stores/session-store"

export function SessionBadge() {
  const status = useSessionStore((state) => state.status)
  const balance = useSessionStore((state) => state.balance)
  const openDialog = useSessionStore((state) => state.openDialog)

  useEffect(() => {
    void useSessionStore.getState().refresh()
  }, [])

  if (status === "loading") {
    return <Skeleton className="h-8 w-28 rounded-md" />
  }

  if (status === "disconnected") {
    return (
      <Button
        size="sm"
        onClick={openDialog}
        aria-label="Connect your AIsa API key"
      >
        <KeyRoundIcon data-icon="inline-start" />
        <span className="hidden sm:inline">Connect AIsa</span>
      </Button>
    )
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={openDialog}
      aria-label={
        balance === null
          ? "AIsa key connected. Manage API key"
          : `AIsa key connected. $${balance.toFixed(2)} available. Manage API key`
      }
    >
      <WalletIcon data-icon="inline-start" />
      <span className="hidden sm:inline">AIsa</span>
      <span className="text-muted-foreground tabular-nums">
        {balance === null ? "Connected" : `$${balance.toFixed(2)}`}
      </span>
    </Button>
  )
}
