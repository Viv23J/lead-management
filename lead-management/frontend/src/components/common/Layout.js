import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/leads': 'Leads',
  '/users': 'User Management',
};

export default function Layout() {
  const location = useLocation();
  const title = Object.entries(pageTitles).find(([path]) => location.pathname.startsWith(path))?.[1] || 'LeadFlow';

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{title}</h1>
        </header>
        <main className="page-body">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
