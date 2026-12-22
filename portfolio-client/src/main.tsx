import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import App from "./App";
import "./index.css";

// Redesign prototype. Loaded on demand so the current site does not ship three.js.
const TowerPage = React.lazy(() => import("./tower/TowerPage"));

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route
          path="/tower"
          element={
            <React.Suspense fallback={null}>
              <TowerPage />
            </React.Suspense>
          }
        />
        <Route path="*" element={<App />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);