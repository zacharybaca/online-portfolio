// src/App.jsx
import React, { useState } from 'react';
import { Routes, Route } from 'react-router-dom';

import './index.css';
import './App.css';

// Component Imports
import Layout from './components/Layout';
import SplashScreen from './components/SplashScreen';
import Home from './pages/Home';
import About from './pages/About';
import ProjectDetail from './pages/ProjectDetail';
import Admin from './pages/Admin';
import EditProject from './pages/EditProject';
import BlogFeed from './components/BlogFeed';

function App() {
  // Play splash screen once per browser session so repeat views and deep links load immediately
  const [showSplash, setShowSplash] = useState(
    () => !sessionStorage.getItem('hasSeenPortfolioSplash')
  );

  const handleSplashComplete = () => {
    sessionStorage.setItem('hasSeenPortfolioSplash', 'true');
    setShowSplash(false);
  };

  return (
    <>
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}

      <div style={{ display: showSplash ? 'none' : 'block' }}>
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/blogs" element={<BlogFeed />} />
            <Route path="/project/:id" element={<ProjectDetail />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/edit/:id" element={<EditProject />} />
          </Routes>
        </Layout>
      </div>
    </>
  );
}

export default App;
