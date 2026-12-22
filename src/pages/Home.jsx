// src/pages/Home.jsx
import React, { useEffect, useState } from 'react';
import Carousel from 'react-bootstrap/Carousel';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import ProjectCard from '../components/ProjectCard';
import useTypewriter from '../hooks/useTypewriter';
import featuredFallback from '../data/featuredFallback.json';

const TYPEWRITER_PHRASES = [
  'Full-Stack MERN Engineer.',
  'Multi-Tenant Web App Builder.',
  'Operational Tooling Developer.',
  'Real-Time Dashboard Architect.',
];

const Home = () => {
  const { isDarkMode } = useTheme();
  const [projects, setProjects] = useState(featuredFallback);
  const [activeFilter, setActiveFilter] = useState('All');
  const [showArchive, setShowArchive] = useState(false);

  const apiUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '';

  const resolveImageUrl = (path) => {
    if (!path) return 'https://via.placeholder.com/800x400';
    if (path.startsWith('http')) return path;
    return `${apiUrl}/${path.replace(/^\//, '')}`;
  };

  const typewriterText = useTypewriter(TYPEWRITER_PHRASES);

  const darkOptions = [
    {
      name: 'Default (Tech Network)',
      value:
        'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop',
    },
    {
      name: 'Moody Forest',
      value: 'https://images.unsplash.com/photo-1511497584788-876760111969?q=80&w=2074',
    },
    {
      name: 'Clean Concrete',
      value: 'https://images.unsplash.com/photo-1485637701894-09ad422f6de6?q=80&w=1994',
    },
    {
      name: 'Circuit Board',
      value: 'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=2070',
    },
    {
      name: 'Deep Space',
      value: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?q=80&w=2022',
    },
  ];

  const lightOptions = [
    { name: 'Dandelion Seeds', value: '/images/dandelion.jpg' },
    { name: 'Green Field', value: '/images/field.jpg' },
    { name: 'Mario World', value: '/images/mario.jpg' },
    { name: 'Open Scenery', value: '/images/scenery.jpg' },
    { name: 'Grass Texture', value: '/images/grass.jpg' },
  ];

  const currentOptions = isDarkMode ? darkOptions : lightOptions;
  const [prevMode, setPrevMode] = useState(isDarkMode);

  const [selectedBg, setSelectedBg] = useState(() => {
    const savedDark = localStorage.getItem('bg_dark');
    const savedLight = localStorage.getItem('bg_light');
    if (isDarkMode) return savedDark || darkOptions[0].value;
    return savedLight || lightOptions[0].value;
  });

  if (isDarkMode !== prevMode) {
    setPrevMode(isDarkMode);
    const savedDark = localStorage.getItem('bg_dark') || darkOptions[0].value;
    const savedLight = localStorage.getItem('bg_light') || lightOptions[0].value;
    setSelectedBg(isDarkMode ? savedDark : savedLight);
  }

  useEffect(() => {
    document.body.style.background = '';
    document.body.style.backgroundImage = '';
    document.body.style.setProperty('--bg-image', `url('${selectedBg}')`);

    if (isDarkMode) localStorage.setItem('bg_dark', selectedBg);
    else localStorage.setItem('bg_light', selectedBg);
  }, [selectedBg, isDarkMode]);

  useEffect(() => {
    const controller = new AbortController();

    fetch(`${apiUrl}/api/projects`, { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setProjects(data);
          setActiveFilter((currentFilter) => {
            const completed = data.filter((p) => !p.status || p.status === 'completed');
            const featured = completed.filter((p) => p.featured);
            const visible = featured.length > 0 ? featured : completed;
            return visible.some((p) => p.tags?.includes(currentFilter)) ? currentFilter : 'All';
          });
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          console.error('Using cached fallback projects:', err);
        }
      });

    return () => controller.abort();
  }, [apiUrl]);

  const completedProjects = projects.filter((p) => !p.status || p.status === 'completed');
  const inProgressProjects = projects.filter((p) => p.status === 'in-progress');

  const featuredCompleted = completedProjects
    .filter((p) => p.featured)
    .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));

  const archivedCompleted = completedProjects.filter((p) => !p.featured);

  // If no projects have been marked featured yet, show all completed projects so none are hidden
  const hasFeatured = featuredCompleted.length > 0;
  const baseCompletedList = hasFeatured ? featuredCompleted : completedProjects;

  const allTags = ['All', ...new Set(baseCompletedList.flatMap((p) => p.tags || []))].sort(
    (a, b) => (a === 'All' ? -1 : b === 'All' ? 1 : a.localeCompare(b))
  );

  const filteredCompleted =
    activeFilter === 'All'
      ? baseCompletedList
      : baseCompletedList.filter((p) => p.tags?.includes(activeFilter));

  return (
    <>
      <article className="portfolio-intro">
        <h1>Hi, I'm Zach.</h1>
        <p>
          I am a{' '}
          <span className="typewriter" aria-label={TYPEWRITER_PHRASES.join(', ')}>
            {typewriterText}
            <span className="typewriter-cursor" aria-hidden="true">
              |
            </span>
          </span>
        </p>
        <p
          style={{
            maxWidth: '640px',
            marginTop: '0.75rem',
            color: 'var(--text-secondary)',
            lineHeight: 1.6,
          }}
        >
          Building multi-tenant MERN applications, real-time dashboards, and internal support
          tooling with clean architecture and production reliability.
        </p>

        {/* Above-the-fold Recruiter Quick Links */}
        <div
          className="hero-links"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px',
            marginTop: '1.25rem',
          }}
        >
          <a
            href="https://github.com/zacharybaca"
            target="_blank"
            rel="noreferrer"
            className="btn-link"
          >
            GitHub
          </a>
          <a
            href="https://www.linkedin.com/in/zacharyjordanbaca/"
            target="_blank"
            rel="noreferrer"
            className="btn-link"
          >
            LinkedIn
          </a>
          <a href="/documents/software-engineer-resume.pdf" target="_blank" rel="noreferrer" className="btn-link">
            Resume (PDF)
          </a>
        </div>

        <div className="theme-selector" style={{ marginTop: '20px', display: 'inline-block' }}>
          <label
            htmlFor="bg-select"
            style={{ marginRight: '10px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}
          >
            {isDarkMode ? '🎨 Dark Theme:' : '☀️ Light Theme:'}
          </label>
          <select
            id="bg-select"
            value={selectedBg}
            onChange={(e) => setSelectedBg(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '5px',
              border: '1px solid var(--border-color)',
              background: isDarkMode ? 'rgba(0,0,0,0.5)' : '#fff',
              color: isDarkMode ? 'var(--text-primary)' : '#000',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            {currentOptions.map((option, index) => (
              <option
                key={index}
                value={option.value}
                style={{ background: isDarkMode ? '#333' : '#fff' }}
              >
                {option.name}
              </option>
            ))}
          </select>
        </div>
      </article>

      <div className="portfolio-project-thumbs">
        <div className="projects-box">
          {/* === SECTION 1: FEATURED COMPLETED PROJECTS === */}
          {baseCompletedList.length > 0 && (
            <>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  margin: '1rem 0',
                }}
              >
                <h2 style={{ color: 'var(--text-primary)', margin: 0 }}>
                  {hasFeatured ? 'Featured Projects' : 'Completed Projects'}
                </h2>

                {hasFeatured && archivedCompleted.length > 0 && (
                  <button
                    type="button"
                    className="filter-btn"
                    onClick={() => setShowArchive((prev) => !prev)}
                  >
                    {showArchive
                      ? 'Hide Archive'
                      : `View Project Archive (${archivedCompleted.length})`}
                  </button>
                )}
              </div>

              {/* Tech-stack filter */}
              <div className="filter-bar" role="group" aria-label="Filter projects by technology">
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    className={`filter-btn${activeFilter === tag ? ' active' : ''}`}
                    onClick={() => setActiveFilter(tag)}
                    aria-pressed={activeFilter === tag}
                  >
                    {tag}
                  </button>
                ))}
              </div>

              <Carousel
                fade
                style={{
                  maxWidth: '800px',
                  margin: '1.5rem auto',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  overflow: 'hidden',
                }}
              >
                {filteredCompleted.map((project) => (
                  <Carousel.Item key={project._id} interval={5000}>
                    <Link to={`/project/${project._id}`} aria-label={`View ${project.title}`}>
                      <div
                        style={{
                          height: '400px',
                          background: '#000',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <img
                          className="d-block w-100"
                          src={resolveImageUrl(project.imageUrls?.[0])}
                          alt={project.title}
                          loading="lazy"
                          decoding="async"
                          style={{
                            objectFit: 'cover',
                            height: '100%',
                            width: '100%',
                            opacity: '0.9',
                          }}
                        />
                      </div>
                    </Link>
                    <Carousel.Caption
                      style={{
                        background: 'rgba(0,0,0,0.75)',
                        padding: '12px',
                        borderRadius: '6px',
                      }}
                    >
                      <h3 style={{ color: '#fff', textShadow: '1px 1px 2px black' }}>
                        {project.title}
                      </h3>
                      <p style={{ color: '#ddd', marginBottom: '4px' }}>
                        {project.description ? project.description.substring(0, 90) + '...' : ''}
                      </p>
                      <Link to={`/project/${project._id}`} style={{ color: '#74c0fc' }}>
                        <small>Click to view case study &rarr;</small>
                      </Link>
                    </Carousel.Caption>
                  </Carousel.Item>
                ))}
              </Carousel>

              {filteredCompleted.length === 0 && (
                <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>
                  No projects match this filter.
                </p>
              )}
            </>
          )}

          {/* === OPTIONAL ARCHIVE SECTION (NON-FEATURED COMPLETED PROJECTS) === */}
          {hasFeatured && showArchive && archivedCompleted.length > 0 && (
            <>
              <hr style={{ margin: '3rem 0', borderColor: 'var(--border-color)' }} />
              <h2 style={{ color: 'var(--text-primary)', margin: '1rem 0' }}>Project Archive</h2>
              <div className="grid">
                {archivedCompleted.map((project) => (
                  <ProjectCard key={project._id} data={project} />
                ))}
              </div>
            </>
          )}

          {/* === SECTION 2: IN PROGRESS (GRID) === */}
          {inProgressProjects.length > 0 && (
            <>
              <hr style={{ margin: '3rem 0', borderColor: 'var(--border-color)' }} />
              <h2
                style={{
                  color: 'var(--text-primary)',
                  margin: '1rem 0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <span className="pulse-dot" aria-hidden="true" />
                Currently In Progress
              </h2>

              <div className="grid">
                {inProgressProjects.map((project) => (
                  <ProjectCard key={project._id} data={project} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default Home;
