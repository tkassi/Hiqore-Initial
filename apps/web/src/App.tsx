import { BrowserRouter } from "react-router-dom"
import { AppRoutes } from "@/routes"
import { useRTL } from "@/hooks/useRTL"

function App() {
  useRTL()

  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

export default App
