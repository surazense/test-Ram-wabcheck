const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

// 1. Setup layout wrapper & sidebar
html = html.replace('<div class="wrap" id="app">', `  <div id="loginOverlay" class="login-overlay">
    <!-- The Auth section will be moved here by JS -->
  </div>

  <div class="app-layout" id="app">
    <!-- Sidebar -->
    <aside class="sidebar">
      <div class="sidebar-header">
        <div class="logo-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 2a3 3 0 0 0-3 3v1a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>
            <path d="M19 9a7 7 0 0 0-14 0"/>
            <path d="M12 12v6"/>
            <path d="m8 18 4 4 4-4"/>
          </svg>
        </div>
        <div>
          <h1 style="font-size: 16px; margin: 0; color: #fff;">IoT Admin</h1>
        </div>
      </div>

      <nav class="sidebar-nav" id="sidebarNav">
        <button class="sidebar-link active" data-tab="home">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          Dashboard
        </button>
        <button class="sidebar-link" data-tab="gateway">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>
          Gateways
        </button>
        <button class="sidebar-link" data-tab="sensor">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          Sensors
        </button>
        <button class="sidebar-link" data-tab="device">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></svg>
          Credentials
        </button>
        <button class="sidebar-link" data-tab="ingest">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>
          Test Ingest
        </button>
        <button class="sidebar-link" data-tab="readings">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
          Readings
        </button>
        <button class="sidebar-link" data-tab="photoLine">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          Photo / LINE
        </button>
      </nav>

      <div class="sidebar-footer">
        <button id="btnLogout" class="sidebar-link" style="color: var(--danger);">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          Logout
        </button>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="main-content">`);

// 2. Remove the old header logo block
html = html.replace(/<div class="logo-icon">[\s\S]*?<\/svg>\s*<\/div>/, '');

// 3. Change header title
html = html.replace(/<h1>IoT Admin Console<\/h1>[\s\S]*?<\/p>/, '<h2>Overview</h2>');

// 4. Remove tabNav
html = html.replace(/<!-- Tabs Navigation -->[\s\S]*?<\/nav>/, '');

// 5. Close layout correctly before the modal
html = html.replace(/<\/div>\s*<!-- Sensor Readings Modal -->/, '    </div>\n    </main>\n  </div>\n\n  <!-- Sensor Readings Modal -->');

// Write back
fs.writeFileSync('index.html', html, 'utf8');
console.log('Restructure complete');
