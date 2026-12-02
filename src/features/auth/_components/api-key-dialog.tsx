import { useEffect, useId, useState } from "react"
import {
  EyeIcon,
  EyeOffIcon,
  KeyRoundIcon,
  LogOutIcon,
  ShieldCheckIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useSessionStore } from "@/stores/session-store"

export function ApiKeyDialog() {
  const open = useSessionStore((state) => state.dialogOpen)
  const closeDialog = useSessionStore((state) => state.closeDialog)
  const connect = useSessionStore((state) => state.connect)
  const disconnect = useSessionStore((state) => state.disconnect)
  const status = useSessionStore((state) => state.status)
  const balance = useSessionStore((state) => state.balance)
  const busy = useSessionStore((state) => state.busy)
  const error = useSessionStore((state) => state.error)

  const id = useId()
  const [apiKey, setApiKey] = useState("")
  const [visible, setVisible] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)

  useEffect(() => {
    if (open) return
    setApiKey("")
    setVisible(false)
    setLocalError(null)
  }, [open])

  const connected = status === "connected"
  const message = localError ?? error

  function submit() {
    const trimmed = apiKey.trim()
    if (trimmed.length < 8) {
      setLocalError("Paste your AIsa API key.")
      return
    }
    setLocalError(null)
    void connect(trimmed)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) closeDialog()
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <img
              src="/logo.png"
              alt=""
              width={24}
              height={24}
              className="size-6 rounded-md object-cover"
            />
            {connected ? "Your AIsa key" : "Connect your AIsa key"}
          </DialogTitle>
          <DialogDescription>
            Sorfee runs every search with your own key, so you only pay for what
            you use. The key is stored in a secure, HttpOnly cookie on this
            server — never in the page or browser storage.
          </DialogDescription>
        </DialogHeader>

        {connected && (
          <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/40 px-3 py-2 text-sm">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <ShieldCheckIcon
                className="size-4 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              Connected
            </span>
            <span className="text-muted-foreground tabular-nums">
              {balance === null
                ? "Balance unavailable"
                : `$${balance.toFixed(2)} available`}
            </span>
          </div>
        )}

        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <Field data-invalid={Boolean(message)}>
            <FieldLabel htmlFor={id}>
              {connected ? "Replace key" : "API key"}
            </FieldLabel>
            <div className="relative">
              <Input
                id={id}
                name="apiKey"
                type={visible ? "text" : "password"}
                value={apiKey}
                onChange={(event) => {
                  setApiKey(event.target.value)
                  if (localError) setLocalError(null)
                }}
                placeholder="sk-…"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                className="pr-10 font-mono"
                aria-invalid={Boolean(message)}
                aria-describedby={`${id}-help`}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
                aria-label={visible ? "Hide API key" : "Show API key"}
                onClick={() => setVisible((current) => !current)}
              >
                {visible ? <EyeOffIcon /> : <EyeIcon />}
              </Button>
            </div>
            <FieldDescription id={`${id}-help`}>
              Create a key at{" "}
              <a
                href="https://console.aisa.one/api-keys"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium underline underline-offset-4 hover:text-foreground"
              >
                console.aisa.one/api-keys
              </a>
              . It is verified once now, then on every request.
            </FieldDescription>
            {message && <FieldError>{message}</FieldError>}
          </Field>

          <DialogFooter className="sm:items-center sm:justify-between">
            {connected ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => void disconnect()}
                disabled={busy}
              >
                <LogOutIcon data-icon="inline-start" />
                Disconnect
              </Button>
            ) : (
              <span />
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={closeDialog}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <KeyRoundIcon data-icon="inline-start" />
                )}
                {busy ? "Verifying…" : connected ? "Replace key" : "Connect"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
