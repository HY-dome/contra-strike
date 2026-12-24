import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ErrorBoundary } from "react-error-boundary";
import { AppContainer, ErrorRender } from "@lark-apaas/client-toolkit-lite";
import App from "./app";
import "./index.css";

// standalone（GitHub Pages 等静态托管）构建会被预设改写成 HashRouter，
// 此时 basename 必须为 "/"，否则 <Router> 拿不到以 basename 开头的路径而整页空白。
const ROUTER_BASENAME = process.env.MIAODA_STANDALONE === "1"
  ? "/"
  : process.env.CLIENT_BASE_PATH || "/";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter basename={ROUTER_BASENAME}>
      <AppContainer>
        <ErrorBoundary
          fallbackRender={({ error, resetErrorBoundary }) => (
            <ErrorRender error={error} resetErrorBoundary={resetErrorBoundary} />
          )}
        >
          <App />
        </ErrorBoundary>
      </AppContainer>
    </BrowserRouter>
  </StrictMode>,
);
