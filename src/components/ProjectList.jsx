// src/components/ProjectList.jsx
import React, { useState } from 'react';
import ProjectCard from './ProjectCard';

const ProjectList = ({ projects }) => {
  const [activeTab, setActiveTab] = useState('featured');

  if (!projects || projects.length === 0) return null;

  const featuredProjects = projects
    .filter((p) => p.featured)
    .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));

  const archivedProjects = projects.filter((p) => !p.featured);

  // Fallback: if no projects have been flagged featured yet, show all under Featured
  const hasFeatured = featuredProjects.length > 0;
  const displayedProjects =
    activeTab === 'featured' ? (hasFeatured ? featuredProjects : projects) : archivedProjects;

  return (
    <div style={{ marginTop: '4rem' }}>
      <hr style={{ borderColor: 'var(--border-color)', marginBottom: '3rem' }} />

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <h2 style={{ color: 'var(--text-primary)', margin: 0 }}>
          {activeTab === 'featured' ? 'Featured Projects' : 'Project Archive'}
        </h2>

        {hasFeatured && archivedProjects.length > 0 && (
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => setActiveTab('featured')}
              style={{
                padding: '0.45rem 1rem',
                borderRadius: '6px',
                border: '1px solid var(--border-color)',
                background:
                  activeTab === 'featured' ? 'var(--accent-color, #007bff)' : 'transparent',
                color: activeTab === 'featured' ? '#fff' : 'var(--text-primary)',
                cursor: 'pointer',
                fontWeight: activeTab === 'featured' ? '600' : '400',
              }}
            >
              Featured ({featuredProjects.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('archive')}
              style={{
                padding: '0.45rem 1rem',
                borderRadius: '6px',
                border: '1px solid var(--border-color)',
                background:
                  activeTab === 'archive' ? 'var(--accent-color, #007bff)' : 'transparent',
                color: activeTab === 'archive' ? '#fff' : 'var(--text-primary)',
                cursor: 'pointer',
                fontWeight: activeTab === 'archive' ? '600' : '400',
              }}
            >
              Archive ({archivedProjects.length})
            </button>
          </div>
        )}
      </div>

      <div
        className="grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '30px',
        }}
      >
        {displayedProjects.map((project) => (
          <ProjectCard key={project._id} data={project} />
        ))}
      </div>
    </div>
  );
};

export default ProjectList;
