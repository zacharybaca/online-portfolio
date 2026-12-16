// src/pages/EditProject.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';

const EditProject = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  // Pre-fill Admin Key if already logged into /admin in this session
  const [adminKey, setAdminKey] = useState(() => sessionStorage.getItem('adminKey') || '');

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    challenge: '',
    solution: '',
    tags: '',
    repoLink: '',
    demoLink: '',
    status: 'completed',
    featured: false,
    displayOrder: 99,
    demoLoginNote: '',
    architectureNotes: '',
    edgeCases: '',
    nextImprovements: '',
  });

  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  // 1. Fetch Existing Data on Load
  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL;
    fetch(`${apiUrl}/api/projects`)
      .then((res) => res.json())
      .then((data) => {
        const found = data.find((p) => p._id === id);
        if (found) {
          setFormData({
            title: found.title || '',
            description: found.description || '',
            challenge: found.challenge || '',
            solution: found.solution || '',
            tags: found.tags ? found.tags.join(', ') : '',
            repoLink: found.repoLink || '',
            demoLink: found.demoLink || '',
            status: found.status || 'completed',
            featured: Boolean(found.featured),
            displayOrder: found.displayOrder ?? 99,
            demoLoginNote: found.demoLoginNote || '',
            architectureNotes: found.architectureNotes || '',
            edgeCases: found.edgeCases || '',
            nextImprovements: Array.isArray(found.nextImprovements)
              ? found.nextImprovements.join('\n')
              : '',
          });
          setExistingImages(found.imageUrls || []);
        } else {
          setMessage('Project not found');
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, [id]);

  const handleTextChange = (e) => {
    const { name, type, value, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const handleFileChange = (e) => {
    setNewFiles(e.target.files);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('Updating...');

    const data = new FormData();
    data.append('title', formData.title);
    data.append('description', formData.description);
    data.append('challenge', formData.challenge);
    data.append('solution', formData.solution);
    data.append('tags', formData.tags);
    data.append('repoLink', formData.repoLink);
    data.append('demoLink', formData.demoLink);
    data.append('status', formData.status);
    data.append('featured', formData.featured);
    data.append('displayOrder', formData.displayOrder);
    data.append('demoLoginNote', formData.demoLoginNote);
    data.append('architectureNotes', formData.architectureNotes);
    data.append('edgeCases', formData.edgeCases);
    data.append('nextImprovements', formData.nextImprovements);

    for (let i = 0; i < newFiles.length; i++) {
      data.append('images', newFiles[i]);
    }

    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const res = await fetch(`${apiUrl}/api/projects/${id}`, {
        method: 'PUT',
        headers: {
          'x-admin-secret': adminKey,
        },
        body: data,
      });

      if (res.ok) {
        setMessage('Update Successful! Redirecting...');
        setTimeout(() => navigate(`/project/${id}`), 1500);
      } else {
        if (res.status === 403) setMessage('Error: Incorrect Admin Key');
        else setMessage('Error updating project');
      }
    } catch (error) {
      console.error(error);
      setMessage('Server Error');
    }
  };

  if (loading) return <div style={{ color: 'white', padding: '2rem' }}>Loading...</div>;

  return (
    <div className="admin-container">
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/admin">&larr; Back to Admin</Link>
      </div>
      <h1>Edit Project</h1>
      <div className="form" style={{ marginTop: 0 }}>
        <form onSubmit={handleSubmit} encType="multipart/form-data">
          <label style={{ color: '#ff6b6b' }}>Admin Key (Required):</label>
          <input
            type="password"
            value={adminKey}
            onChange={(e) => setAdminKey(e.target.value)}
            placeholder="Enter Admin Key..."
            required
            style={{ border: '1px solid #ff6b6b' }}
          />

          <label>Project Title:</label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleTextChange}
            required
          />

          <div style={{ display: 'flex', gap: '20px', alignItems: 'center', margin: '10px 0' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
              <input
                type="checkbox"
                name="featured"
                checked={formData.featured}
                onChange={handleTextChange}
              />
              Featured Flagship Project
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
              Order:
              <input
                type="number"
                name="displayOrder"
                value={formData.displayOrder}
                onChange={handleTextChange}
                style={{ width: '70px' }}
              />
            </label>
          </div>

          <label>Status:</label>
          <select
            name="status"
            value={formData.status}
            onChange={handleTextChange}
            style={{ padding: '10px', borderRadius: '5px', width: '100%' }}
          >
            <option value="completed">Completed</option>
            <option value="in-progress">In Progress</option>
          </select>

          <label>Description:</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleTextChange}
            rows="4"
            required
          />

          <label>Tags:</label>
          <input type="text" name="tags" value={formData.tags} onChange={handleTextChange} />

          <label>Architecture &amp; Key Decisions:</label>
          <textarea
            name="architectureNotes"
            value={formData.architectureNotes}
            onChange={handleTextChange}
            rows="3"
            placeholder="Why HTTP-only JWT cookies, multi-tenant query scoping, WebSocket room structure, etc."
          />

          <label>Technical Challenge:</label>
          <textarea
            name="challenge"
            value={formData.challenge}
            onChange={handleTextChange}
            rows="3"
            placeholder="What was the hardest part of this project?"
          />

          <label>Solution:</label>
          <textarea
            name="solution"
            value={formData.solution}
            onChange={handleTextChange}
            rows="3"
            placeholder="How did you solve the technical hurdle?"
          />

          <label>Edge Cases &amp; Error Handling:</label>
          <textarea
            name="edgeCases"
            value={formData.edgeCases}
            onChange={handleTextChange}
            rows="2"
            placeholder="How invalid payloads, unauthorized access, empty states, or API failures are handled."
          />

          <label>What I&apos;d Improve Next (one item per line):</label>
          <textarea
            name="nextImprovements"
            value={formData.nextImprovements}
            onChange={handleTextChange}
            rows="3"
            placeholder={'Add Redis caching for tenant configs\nAdd rate limiting on auth routes'}
          />

          <label>Add MORE Images (Optional):</label>
          <input type="file" name="images" multiple accept="image/*" onChange={handleFileChange} />
          {existingImages.length > 0 && (
            <p style={{ fontSize: '0.8rem', color: '#ccc' }}>
              Currently has {existingImages.length} images.
            </p>
          )}

          <label>GitHub Repo:</label>
          <input
            type="text"
            name="repoLink"
            value={formData.repoLink}
            onChange={handleTextChange}
          />

          <label>Live Demo:</label>
          <input
            type="text"
            name="demoLink"
            value={formData.demoLink}
            onChange={handleTextChange}
          />

          <label>Demo Login Note (for recruiters):</label>
          <input
            type="text"
            name="demoLoginNote"
            value={formData.demoLoginNote}
            onChange={handleTextChange}
            placeholder="e.g., Click 'One-Click Demo Login' on the sign-in screen"
          />

          <button type="submit">Save Changes</button>
        </form>
        {message && <p style={{ marginTop: '1rem', color: 'var(--text-primary)' }}>{message}</p>}
      </div>
    </div>
  );
};

export default EditProject;
