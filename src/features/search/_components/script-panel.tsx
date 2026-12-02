import { useState } from "react"
import { CopyIcon, RefreshCwIcon, SparklesIcon } from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import {
  DEFAULT_SCRIPT_OPTIONS,
  ESTIMATED_SCRIPT_COST,
  SCRIPT_AUDIENCES,
  SCRIPT_AUDIENCE_LABELS,
  SCRIPT_LANGUAGES,
  SCRIPT_LENGTHS,
  SCRIPT_TONES,
  SCRIPT_TONE_LABELS,
  type ScriptAudience,
  type ScriptLanguage,
  type ScriptOptions,
  type ScriptTone,
} from "@/lib/constants"
import type { RankedProduct } from "@/lib/schemas"
import { useScript } from "@/hooks/use-script"

function ScriptControls({
  options,
  onChange,
}: {
  options: ScriptOptions
  onChange: (options: ScriptOptions) => void
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div className="space-y-1">
        <Label htmlFor="script-tone" className="text-xs text-muted-foreground">
          Tone
        </Label>
        <Select
          value={options.tone}
          onValueChange={(value) =>
            onChange({ ...options, tone: value as ScriptTone })
          }
        >
          <SelectTrigger id="script-tone" size="sm" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SCRIPT_TONES.map((tone) => (
              <SelectItem key={tone} value={tone}>
                {SCRIPT_TONE_LABELS[tone]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1">
        <Label
          htmlFor="script-length"
          className="text-xs text-muted-foreground"
        >
          Length
        </Label>
        <Select
          value={String(options.lengthSeconds)}
          onValueChange={(value) =>
            onChange({
              ...options,
              lengthSeconds:
                SCRIPT_LENGTHS.find(
                  (length) => String(length) === value,
                ) ?? 30,
            })
          }
        >
          <SelectTrigger id="script-length" size="sm" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SCRIPT_LENGTHS.map((length) => (
              <SelectItem key={length} value={String(length)}>
                {length} seconds
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1">
        <Label
          htmlFor="script-audience"
          className="text-xs text-muted-foreground"
        >
          Audience
        </Label>
        <Select
          value={options.audience}
          onValueChange={(value) =>
            onChange({ ...options, audience: value as ScriptAudience })
          }
        >
          <SelectTrigger id="script-audience" size="sm" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SCRIPT_AUDIENCES.map((audience) => (
              <SelectItem key={audience} value={audience}>
                {SCRIPT_AUDIENCE_LABELS[audience]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1">
        <Label
          htmlFor="script-language"
          className="text-xs text-muted-foreground"
        >
          Language
        </Label>
        <Select
          value={options.language}
          onValueChange={(value) =>
            onChange({ ...options, language: value as ScriptLanguage })
          }
        >
          <SelectTrigger id="script-language" size="sm" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SCRIPT_LANGUAGES.map((language) => (
              <SelectItem key={language} value={language}>
                {language}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}

export function ScriptPanel({ product }: { product: RankedProduct }) {
  const [options, setOptions] = useState<ScriptOptions>(DEFAULT_SCRIPT_OPTIONS)
  const { script, status, error, generate } = useScript(product, options)
  const loading = status === "loading"

  if (!script) {
    return (
      <div className="space-y-3">
        <ScriptControls options={options} onChange={setOptions} />

        <Empty className="border py-10">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SparklesIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>{options.lengthSeconds}-second script</EmptyTitle>
            <EmptyDescription>
              A spoken hook, shot list, caption and extra angles, written from
              this product&apos;s live data.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => void generate()} disabled={loading}>
              {loading ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <SparklesIcon data-icon="inline-start" />
              )}
              {loading ? "Writing…" : "Generate script"}
              <span className="text-xs opacity-70">
                ~${ESTIMATED_SCRIPT_COST.toFixed(2)}
              </span>
            </Button>
          </EmptyContent>
        </Empty>

        {error && (
          <Alert variant="destructive">
            <AlertTitle>Could not generate</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <ScriptControls options={options} onChange={setOptions} />

      {script.generatedBy === "fallback" && (
        <Alert>
          <AlertTitle>Offline draft</AlertTitle>
          <AlertDescription>
            The AI writer was unavailable, so this is a local template. Edit it
            before posting.
          </AlertDescription>
        </Alert>
      )}

      <section className="space-y-1.5">
        <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Hook
        </h3>
        <p className="text-base font-medium">{script.hook}</p>
      </section>

      <Separator />

      <section className="space-y-1.5">
        <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Voiceover
        </h3>
        <p className="whitespace-pre-wrap text-sm leading-relaxed">
          {script.script}
        </p>
      </section>

      {script.shots.length > 0 && (
        <>
          <Separator />
          <section className="space-y-2">
            <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Shot list
            </h3>
            <ol className="space-y-2">
              {script.shots.map((shot, index) => (
                <li key={`${shot.time}-${index}`} className="flex gap-3 text-sm">
                  <Badge variant="outline" className="mt-0.5 shrink-0 tabular-nums">
                    {shot.time}
                  </Badge>
                  <span className="leading-relaxed">{shot.shot}</span>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}

      {(script.caption || script.hashtags.length > 0) && (
        <>
          <Separator />
          <section className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Caption
              </h3>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => {
                  const text = [script.caption, script.hashtags.join(" ")]
                    .filter(Boolean)
                    .join("\n\n")
                  void navigator.clipboard
                    .writeText(text)
                    .then(() => toast.success("Caption copied."))
                    .catch(() => toast.error("Could not copy the caption."))
                }}
              >
                <CopyIcon data-icon="inline-start" />
                Copy
              </Button>
            </div>
            {script.caption && (
              <p className="text-sm leading-relaxed">{script.caption}</p>
            )}
            {script.hashtags.length > 0 && (
              <p className="text-sm text-muted-foreground">
                {script.hashtags.join(" ")}
              </p>
            )}
          </section>
        </>
      )}

      {script.ideas.length > 0 && (
        <>
          <Separator />
          <section className="space-y-2">
            <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              More angles
            </h3>
            <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
              {script.ideas.map((idea) => (
                <li key={idea}>{idea}</li>
              ))}
            </ul>
          </section>
        </>
      )}

      <Separator />

      <Button
        variant="outline"
        size="sm"
        onClick={() => void generate(true)}
        disabled={loading}
      >
        {loading ? (
          <Spinner data-icon="inline-start" />
        ) : (
          <RefreshCwIcon data-icon="inline-start" />
        )}
        {loading ? "Rewriting…" : "Generate again"}
        <span className="text-xs opacity-70">
          ~${ESTIMATED_SCRIPT_COST.toFixed(2)}
        </span>
      </Button>
    </div>
  )
}
