// src/pages/ProjectDetail.jsx
import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import featuredFallback from '../data/featuredFallback.json';

const ProjectDetail = () => {
  const { id } = useParams();
  const [project, setProject] = useState(() => featuredFallback.find((p) => p._id === id) || null);
  const [loading, setLoading] = useState(() => !featuredFallback.some((p) => p._id === id));

  const apiUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '';

  const resolveImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `${apiUrl}/${path.replace(/^\//, '')}`;
  };

  useEffect(() => {
    fetch(`${apiUrl}/api/projects`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          const matched = data.find((p) => p._id === id);
          setProject(matched || featuredFallback.find((p) => p._id === id) || null);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id, apiUrl]);

  if (loading) {
    return (
      <div style={{ color: 'var(--text-primary)', padding: '2rem' }}>Initializing System...</div>
    );
  }

  if (!project) {
    return (
      <div style={{ color: 'var(--text-primary)', padding: '2rem' }}>
        <h2>Project Not Found</h2>
        <Link to="/" className="btn-link">
          Return Home
        </Link>
      </div>
    );
  }

  return (
    <article className="portfolio-about">
      <nav className="nav">
        <Link to="/">
          <span>&larr;</span> Back
        </Link>
      </nav>

      <div className="inner-wrapper">
        <div className="project-info-box box">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <h1 id="project-heading" style={{ margin: 0 }}>
              {project.title}
            </h1>
            {project.featured && (
              <span
                className="badge"
                style={{ background: '#007bff', color: '#fff', fontWeight: '600' }}
              >
                Flagship Project
              </span>
            )}
          </div>

          <div className="tags" style={{ margin: '1rem 0 1.5rem' }}>
            {project.tags &&
              project.tags.map((tag, i) => (
                <span key={i} className="badge">
                  {tag}
                </span>
              ))}
          </div>

          <div className="project-links" style={{ marginBottom: '1.5rem' }}>
            {project.demoLink && (
              <a
                href={project.demoLink}
                target="_blank"
                rel="noreferrer"
                className="btn-link"
                style={{ display: 'inline-block', marginRight: '10px' }}
              >
                Live Demo
              </a>
            )}
            {project.repoLink && (
              <a
                href={project.repoLink}
                target="_blank"
                rel="noreferrer"
                className="btn-link"
                style={{ display: 'inline-block' }}
              >
                Source Code
              </a>
            )}
          </div>

          {project.demoLoginNote && (
            <div
              style={{
                padding: '0.85rem 1rem',
                marginBottom: '1.75rem',
                borderRadius: '6px',
                borderLeft: '4px solid #339af0',
                background: 'rgba(51, 154, 240, 0.12)',
                color: 'var(--text-primary)',
                fontSize: '0.95rem',
              }}
            >
              <strong>Quick Demo Access:</strong> {project.demoLoginNote}
            </div>
          )}

          <div className="case-study-section">
            <h3>Overview</h3>
            <p>{project.description}</p>

            {project.architectureNotes && (
              <>
                <h3 style={{ marginTop: '2rem', color: '#74c0fc' }}>
                  Architecture &amp; Key Decisions
                </h3>
                <p style={{ whiteSpace: 'pre-line' }}>{project.architectureNotes}</p>
              </>
            )}

            {project.challenge && (
              <>
                <h3 style={{ marginTop: '2rem', color: '#ff6b6b' }}>Technical Challenge</h3>
                <p style={{ whiteSpace: 'pre-line' }}>{project.challenge}</p>
              </>
            )}

            {project.solution && (
              <>
                <h3 style={{ marginTop: '2rem', color: '#51cf66' }}>
                  Solution &amp; Implementation
                </h3>
                <p style={{ whiteSpace: 'pre-line' }}>{project.solution}</p>
              </>
            )}

            {project.edgeCases && (
              <>
                <h3 style={{ marginTop: '2rem', color: '#ffd43b' }}>
                  Edge Cases &amp; Error Handling
                </h3>
                <p style={{ whiteSpace: 'pre-line' }}>{project.edgeCases}</p>
              </>
            )}

            {Array.isArray(project.nextImprovements) && project.nextImprovements.length > 0 && (
              <>
                <h3 style={{ marginTop: '2rem', color: '#b197fc' }}>What I&apos;d Improve Next</h3>
                <ul style={{ paddingLeft: '1.25rem', lineHeight: 1.7 }}>
                  {project.nextImprovements.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>

        <div className="project-images box" style={{ background: 'transparent', border: 'none' }}>
          {project.imageUrls &&
            project.imageUrls.map((url, i) => (
              <img
                key={i}
                src={resolveImageUrl(url)}
                alt={`${project.title} screenshot ${i + 1}`}
                className="project-img"
                loading="lazy"
                decoding="async"
              />
            ))}
        </div>
      </div>
    </article>
  );
};

export default ProjectDetail;
