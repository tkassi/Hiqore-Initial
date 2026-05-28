import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { Toaster } from "sonner"
import "./i18n"
import "./index.css"
import App from "./App"
import { QueryProvider } from "./components/providers/QueryProvider"

// Fix for react-day-picker removeChild error
const originalRemoveChild = Node.prototype.removeChild
Node.prototype.removeChild = function(child: Node) {
  if (!this.contains(child)) {
    console.debug("Suppressed removeChild error: node is not a child")
    return child
  }
  return originalRemoveChild.call(this, child)
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryProvider>
      <App />
      <Toaster
        position="top-right"
        richColors
        closeButton
        toastOptions={{
          className: "border-border",
        }}
      />
    </QueryProvider>
  </StrictMode>
)
