import { useEffect } from "react"

export function useUnsavedChanges(isDirty: boolean, isSubmitting: boolean) {
  const shouldBlock = isDirty && !isSubmitting

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (shouldBlock) {
        e.preventDefault()
        e.returnValue = ""
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [shouldBlock])
}
