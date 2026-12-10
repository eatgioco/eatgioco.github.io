import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { t } from "@/i18n"

export function Loading() {
  return (
    <p className="p-4 text-muted-foreground" role="status">
      {t("common.loading")}
    </p>
  )
}

export function LoadFailed({ retry }: { retry: () => void }) {
  return (
    <Alert variant="destructive">
      <AlertDescription className="flex flex-col items-start gap-2">
        {t("error.load")}
        <Button variant="outline" onClick={retry}>
          {t("common.retry")}
        </Button>
      </AlertDescription>
    </Alert>
  )
}
