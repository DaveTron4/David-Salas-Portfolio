import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./index.css";
import Loader from "./tower/Loader";

const HomePage = React.lazy(() => import("./tower/HomePage"));

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <>
              <Loader />
              <React.Suspense fallback={null}>
                <HomePage />
              </React.Suspense>
            </>
          }
        />
        {/* Addresses the previous site had */}
        <Route path="/projects" element={<Navigate to="/#work" replace />} />
        <Route path="/about" element={<Navigate to="/#about" replace />} />
        <Route path="/contact" element={<Navigate to="/#contact" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
