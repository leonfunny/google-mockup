/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import App from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <BrowserRouter basename="/google-mockup">
      <Routes>
        {/* Main page - shows everything */}
        <Route path="/" element={<App mode="full" />} />

        {/* Auto page - shows only Auto Retouch Studio */}
        <Route path="/auto" element={<App mode="auto" />} />

        {/* Banner page - Hero Banner Generator */}
        <Route path="/banner" element={<App mode="banner" />} />

        {/* Redirect any other path to main */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
