import { create } from "zustand"

type SessionStatus = "loading" | "connected" | "disconnected"

type SessionStore = {
  status: SessionStatus
  balance: number | null
  error: string | null
  dialogOpen: boolean
  busy: boolean
  refresh: () => Promise<void>
  connect: (apiKey: string) => Promise<void>
  disconnect: () => Promise<void>
  openDialog: () => void
  closeDialog: () => void
  markDisconnected: () => void
}

function balanceOf(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : null
}

function errorOf(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "error" in payload) {
    if (typeof payload.error === "string" && payload.error) return payload.error
  }
  return fallback
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// Bumped whenever the key changes, so a slow check from the previous key can
// never overwrite the result of a newer connect or disconnect.
let epoch = 0
let refreshRun = 0

export const useSessionStore = create<SessionStore>()((set, get) => ({
  status: "loading",
  balance: null,
  error: null,
  dialogOpen: false,
  busy: false,

  refresh: async () => {
    const run = ++refreshRun
    const startEpoch = epoch
    const stale = () => run !== refreshRun || startEpoch !== epoch

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch("/api/session", {
          cache: "no-store",
          credentials: "same-origin",
        })
        const payload: unknown = await response.json().catch(() => null)
        if (stale()) return

        if (!response.ok) {
          if (response.status >= 500 && attempt === 0) {
            await sleep(500)
            continue
          }
          set({
            status: "disconnected",
            balance: null,
            error: errorOf(payload, "Could not check your session."),
          })
          return
        }

        if (
          payload &&
          typeof payload === "object" &&
          "connected" in payload &&
          payload.connected === true
        ) {
          set({
            status: "connected",
            balance:
              "balance" in payload
                ? (balanceOf(payload.balance) ?? get().balance)
                : get().balance,
            error: null,
            dialogOpen: false,
          })
          return
        }

        set({
          status: "disconnected",
          balance: null,
          error: null,
          dialogOpen: true,
        })
        return
      } catch {
        if (stale()) return
        if (attempt === 0) {
          await sleep(600)
          continue
        }

        // The server was unreachable. Keep a session we already had instead of
        // logging the user out over one failed check.
        const message = "Could not reach the server to check your session."
        set((state) =>
          state.status === "connected"
            ? { error: message }
            : {
                status: "disconnected",
                balance: null,
                error: message,
                dialogOpen: false,
              },
        )
        return
      }
    }
  },

  connect: async (apiKey) => {
    epoch += 1
    set({ busy: true, error: null })

    try {
      const response = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey }),
        cache: "no-store",
        credentials: "same-origin",
      })
      const payload: unknown = await response.json().catch(() => null)

      if (!response.ok) {
        epoch += 1
        set({
          busy: false,
          error: errorOf(payload, "Could not verify that key."),
        })
        return
      }

      epoch += 1
      set({
        status: "connected",
        balance:
          payload && typeof payload === "object" && "balance" in payload
            ? balanceOf(payload.balance)
            : null,
        error: null,
        busy: false,
        dialogOpen: false,
      })
    } catch {
      epoch += 1
      set({
        busy: false,
        error: "Could not reach the server to verify that key.",
      })
    }
  },

  disconnect: async () => {
    epoch += 1
    set({ busy: true })

    try {
      await fetch("/api/session", {
        method: "DELETE",
        credentials: "same-origin",
      })
    } catch {
      // The cookie is cleared on the next successful request anyway.
    }

    epoch += 1
    set({
      status: "disconnected",
      balance: null,
      error: null,
      busy: false,
      dialogOpen: false,
    })
  },

  openDialog: () => set({ dialogOpen: true, error: null }),
  closeDialog: () => set({ dialogOpen: false, error: null }),
  markDisconnected: () => {
    epoch += 1
    set({
      status: "disconnected",
      balance: null,
      error: null,
      dialogOpen: true,
    })
  },
}))