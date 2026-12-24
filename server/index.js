
// 1. IMPORT & SETUP
import process from 'process';
import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import multer from 'multer'; // Handles file uploads
import fs from 'fs'; // Handles file system (creating folders)
import path from 'path'; // Handles file paths
import { fileURLToPath } from 'url';

// FIX: Recreate __dirname for ES Modules (it doesn't exist by default)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const { connect, Schema, model } = mongoose;
const app = express();

// 2. MIDDLEWARE
app.use(express.json());

const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

app.use(
  cors({
    origin: allowedOrigins,
  })
);

// Cache static project screenshots for 7 days
app.use(
  '/images',
  express.static(path.join(__dirname, '../public/images'), {
    maxAge: '7d',
  })
);

// Admin authentication middleware
const requireAdmin = (req, res, next) => {
  const secret = process.env.ADMIN_SECRET;
  if (!secret || req.headers['x-admin-secret'] !== secret) {
    return res.status(403).json({ message: 'Unauthorized' });
  }
  next();
};

// --- HELPERS ---
// Helper to clean project names for folders (e.g. "My App" -> "my-app")
const sanitizeName = (name) => {
  return String(name || 'untitled-project')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '-');
};

// Helper to parse boolean values sent via FormData ("true"/"false") or JSON
const parseBoolean = (val) => {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') return val.toLowerCase() === 'true';
  return false;
};

// Helper to parse list fields (accepts an array or newline-separated string)
const parseStringArray = (val) => {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((item) => String(item).trim()).filter(Boolean);
  return String(val)
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
};

// Helper to parse tags (accepts an array or comma-separated string)
const parseTags = (val) => {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((t) => String(t).trim()).filter(Boolean);
  return String(val)
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
};

// --- MULTER CONFIGURATION (For File Uploads) ---
const projectsImagesDir = path.resolve(__dirname, '../public/images/projects');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Define path: Go up one level from 'server' folder, then into 'public/images/projects'
    const folderName = sanitizeName(req.body.title || 'untitled-project');
    const uploadPath = path.join(projectsImagesDir, folderName);

    // Create the folder if it doesn't exist
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }

    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    // Create unique filename to prevent overwriting
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const cleanFileName = file.originalname.replace(/[^a-zA-Z0-9.]/g, '_');
    cb(null, uniqueSuffix + '-' + cleanFileName);
  },
});

// Using .any() is safer to prevent "Unexpected field" errors
const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max per file
    files: 10, // max 10 files per request
  },
  fileFilter: (req, file, cb) => {
    if (allowedMimeTypes.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, WebP, and GIF images are allowed'));
    }
  },
});
// ----------------------------------------------

// 3. CONNECT TO MONGODB
const mongoUri = process.env.MONGO_URI;

if (!mongoUri) {
  console.error('FATAL ERROR: MONGO_URI is not defined in .env file');
  process.exit(1);
}

connect(mongoUri)
  .then(() => console.log('Connected to MongoDB'))
  .catch((err) => console.error('Could not connect to MongoDB', err));

// 4. DEFINE THE PROJECT SCHEMA
const projectSchema = new Schema({
  title: String,
  description: String,
  challenge: String, // Technical hurdles
  solution: String, // How you solved it
  imageUrls: [String],
  tags: [String],
  repoLink: String,
  demoLink: String,
  status: {
    type: String,
    enum: ['completed', 'in-progress'],
    default: 'completed',
  },
  // Curation & Case Study Fields
  featured: {
    type: Boolean,
    default: false,
  },
  displayOrder: {
    type: Number,
    default: 99,
  },
  demoLoginNote: {
    type: String,
    default: '',
  },
  architectureNotes: {
    type: String,
    default: '',
  },
  edgeCases: {
    type: String,
    default: '',
  },
  nextImprovements: {
    type: [String],
    default: [],
  },
});

const Project = model('Project', projectSchema);

// DEFINE THE BLOG POST SCHEMA
const blogSchema = new Schema(
  {
    // 1. Core Content
    title: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
      // PRO TIP: Store this as Markdown so you can easily write code blocks
    },
    summary: {
      type: String,
      required: true,
      // A short 1-2 sentence preview for the main blog page
    },

    // 2. Metadata & SEO
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      // Example: "my-first-post". Used for URLs like: stackbyzach.dev/blog/my-first-post
    },
    tags: [String], // e.g. ["React", "Tutorial", "Career"]

    // 3. Visuals
    coverImage: String, // URL to the main header image

    // 4. Admin Workflow
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft',
      // Allows you to save work without the world seeing it
    },
  },
  {
    timestamps: true, // AUTOMATICALLY adds 'createdAt' and 'updatedAt' fields
  }
);

const BlogPost = model('BlogPost', blogSchema);

// ==========================================
// BLOG ROUTES
// ==========================================

// GET (Public): Fetch only PUBLISHED posts for the main blog page
app.get('/api/blog', async (req, res) => {
  try {
    // Sort by 'createdAt' descending (newest first)
    const posts = await BlogPost.find({ status: 'published' }).sort({ createdAt: -1 });
    res.set('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET (Admin): Fetch ALL posts (Drafts + Published)
// Access this via your Admin Dashboard
app.get('/api/blog/all', requireAdmin, async (req, res) => {
  try {
    const posts = await BlogPost.find().sort({ createdAt: -1 });
    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET (Public): Fetch a single PUBLISHED post by its SLUG (e.g., /blog/my-first-post)
app.get('/api/blog/:slug', async (req, res) => {
  try {
    const post = await BlogPost.findOne({
      slug: req.params.slug,
      status: 'published',
    });
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }
    res.set('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.json(post);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST (Admin): Create a new Blog Post
app.post('/api/blog', requireAdmin, async (req, res) => {
  try {
    const { title, content, summary, tags, coverImage, status, customSlug } = req.body;

    // Auto-generate slug from title if not provided (e.g. "My Post" -> "my-post")
    const finalSlug = customSlug || sanitizeName(title);

    const newPost = new BlogPost({
      title,
      content,
      summary,
      tags: parseTags(tags),
      coverImage,
      status: status || 'draft',
      slug: finalSlug,
    });

    await newPost.save();
    res.json(newPost);
  } catch (error) {
    // Handle duplicate slug error (code 11000)
    if (error.code === 11000) {
      return res.status(400).json({ message: 'A post with this URL slug already exists.' });
    }
    res.status(400).json({ message: error.message });
  }
});

// PUT (Admin): Update a Blog Post
app.put('/api/blog/:id', requireAdmin, async (req, res) => {
  try {
    const { title, content, summary, tags, coverImage, status, slug } = req.body;
    const post = await BlogPost.findById(req.params.id);

    if (!post) return res.status(404).json({ message: 'Post not found' });

    // Update fields if they are sent (allows clearing optional fields with "")
    if (title !== undefined) post.title = title;
    if (content !== undefined) post.content = content;
    if (summary !== undefined) post.summary = summary;
    if (tags !== undefined) post.tags = parseTags(tags);
    if (coverImage !== undefined) post.coverImage = coverImage;
    if (status !== undefined) post.status = status;
    if (slug !== undefined) post.slug = slug;

    await post.save();
    res.json(post);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'A post with this URL slug already exists.' });
    }
    res.status(500).json({ message: error.message });
  }
});

// DELETE (Admin): Delete a Blog Post
app.delete('/api/blog/:id', requireAdmin, async (req, res) => {
  try {
    await BlogPost.findByIdAndDelete(req.params.id);
    res.json({ message: 'Blog post deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ==========================================
// PROJECT ROUTES
// ==========================================

// GET: Fetch all projects (Flagship first, ordered by displayOrder)
app.get('/api/projects', async (req, res) => {
  try {
    const projects = await Project.find().sort({ featured: -1, displayOrder: 1, _id: -1 });
    res.set('Cache-Control', 'no-cache');
    res.json(projects);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST: Add a new project (Handles Text + Files)
app.post('/api/projects', requireAdmin, upload.any(), async (req, res) => {
  try {
    const {
      title,
      description,
      challenge,
      solution,
      tags,
      repoLink,
      demoLink,
      status,
      featured,
      displayOrder,
      demoLoginNote,
      architectureNotes,
      edgeCases,
      nextImprovements,
    } = req.body;

    const imageUrls = (req.files || []).map((file) => {
      const folderName = path.basename(file.destination);
      return `/images/projects/${folderName}/${file.filename}`;
    });

    const newProject = new Project({
      title,
      description,
      challenge,
      solution,
      tags: parseTags(tags),
      imageUrls,
      repoLink,
      demoLink,
      status: status || 'completed',
      featured: parseBoolean(featured),
      displayOrder: displayOrder !== undefined && displayOrder !== '' ? Number(displayOrder) : 99,
      demoLoginNote: demoLoginNote || '',
      architectureNotes: architectureNotes || '',
      edgeCases: edgeCases || '',
      nextImprovements: parseStringArray(nextImprovements),
    });

    await newProject.save();
    res.json(newProject);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT: Update an existing project
app.put('/api/projects/:id', requireAdmin, upload.any(), async (req, res) => {
  try {
    const {
      title,
      description,
      challenge,
      solution,
      tags,
      repoLink,
      demoLink,
      status,
      featured,
      displayOrder,
      demoLoginNote,
      architectureNotes,
      edgeCases,
      nextImprovements,
    } = req.body;

    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (title !== undefined) project.title = title;
    if (description !== undefined) project.description = description;
    if (challenge !== undefined) project.challenge = challenge;
    if (solution !== undefined) project.solution = solution;
    if (tags !== undefined) project.tags = parseTags(tags);
    if (repoLink !== undefined) project.repoLink = repoLink;
    if (demoLink !== undefined) project.demoLink = demoLink;
    if (status !== undefined) project.status = status;
    if (featured !== undefined) project.featured = parseBoolean(featured);
    if (displayOrder !== undefined && displayOrder !== '') {
      project.displayOrder = Number(displayOrder);
    }
    if (demoLoginNote !== undefined) project.demoLoginNote = demoLoginNote;
    if (architectureNotes !== undefined) project.architectureNotes = architectureNotes;
    if (edgeCases !== undefined) project.edgeCases = edgeCases;
    if (nextImprovements !== undefined) {
      project.nextImprovements = parseStringArray(nextImprovements);
    }

    if (req.files && req.files.length > 0) {
      const newImageUrls = req.files.map((file) => {
        const folderName = path.basename(file.destination);
        return `/images/projects/${folderName}/${file.filename}`;
      });
      project.imageUrls.push(...newImageUrls);
    }

    await project.save();
    res.json(project);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE: Delete a project
app.delete('/api/projects/:id', requireAdmin, async (req, res) => {
  try {
    // 1. Find the project first (so we know which folder to delete)
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // 2. Delete the images folder safely (guarding against path traversal)
    const folderName = sanitizeName(project.title || 'untitled-project');
    const folderPath = path.resolve(projectsImagesDir, folderName);

    if (folderPath.startsWith(projectsImagesDir + path.sep) && fs.existsSync(folderPath)) {
      fs.rmSync(folderPath, { recursive: true, force: true });
    }

    // 3. Delete from Database
    await Project.findByIdAndDelete(req.params.id);

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
});

// 6. START SERVER
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
