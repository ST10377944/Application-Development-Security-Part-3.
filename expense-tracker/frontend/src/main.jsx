import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: '#1c1c28', color: '#e8e8f0', border: '1px solid #2e2e45', fontFamily: "'DM Sans', sans-serif" },
          success: { iconTheme: { primary: '#22d3a0', secondary: '#0a0a0f' } },
          error:   { iconTheme: { primary: '#ff4d6a', secondary: '#0a0a0f' } },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
);
