# TechBlog - Production-Ready Blog Platform

A full-stack blog platform built with React, Node.js, Express, and MongoDB. Features JWT authentication, rich content management, search, and more.

## 🎯 Features

### Core Features
- ✅ User authentication with JWT
- ✅ Create, read, update, delete blog posts
- ✅ Rich text support with Markdown
- ✅ Comment system on posts
- ✅ Full-text search across posts
- ✅ Category and tag filtering
- ✅ Post likes and bookmarks
- ✅ Reading time calculation
- ✅ Trending posts algorithm
- ✅ Dark mode toggle

### Advanced Features
- ✅ View count tracking
- ✅ Admin dashboard for content management
- ✅ User profiles with bookmarks
- ✅ Image uploads with Cloudinary
- ✅ Redis caching for performance
- ✅ Email notifications (newsletter-ready)
- ✅ Input validation (frontend & backend)
- ✅ Error handling & logging

## 🏗️ Tech Stack

### Backend
- **Node.js + Express.js** - Server framework
- **MongoDB + Mongoose** - Database
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **Cloudinary** - Image hosting
- **Redis** - Caching layer
- **express-validator** - Input validation

### Frontend
- **React 19** - UI framework
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **React Router** - Navigation
- **Axios** - HTTP client
- **React Query** - State management
- **date-fns** - Date utilities
- **react-hot-toast** - Notifications

## 📁 Project Structure

```
blog-platform/
├── backend/                 # Node.js + Express server
│   ├── src/
│   │   ├── config/         # Database & env config
│   │   ├── models/         # Mongoose schemas
│   │   ├── controllers/    # Business logic
│   │   ├── routes/         # API endpoints
│   │   ├── middleware/     # Auth, validation, error
│   │   ├── services/       # External integrations
│   │   └── utils/          # Helper functions
│   ├── server.js           # Server entry point
│   ├── app.js             # Express app config
│   ├── .env              # Environment variables
│   └── package.json       # Dependencies
│
└── frontend/               # React + Vite app
    ├── src/
    │   ├── components/     # Reusable components
    │   ├── pages/         # Page components
    │   ├── context/       # Context providers (Auth, Theme)
    │   ├── hooks/         # Custom hooks
    │   ├── api/           # Axios client
    │   ├── utils/         # Formatters, validators
    │   ├── styles/        # Global & module CSS
    │   └── App.jsx        # Main app component
    ├── index.html         # HTML entry point
    ├── vite.config.js     # Vite configuration
    ├── tailwind.config.js # Tailwind configuration
    ├── postcss.config.js  # PostCSS configuration
    └── package.json       # Dependencies
```

## 🚀 Quick Start

### Prerequisites
- Node.js 16+
- MongoDB (local or Atlas)
- npm or yarn

### 1. Backend Setup
```bash
cd backend
npm install
npm run dev
# Server runs on http://localhost:5000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
# Frontend runs on http://localhost:5173
```

### 3. Environment Variables

**Backend** (`.env`)
```
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/blogDB
JWT_SECRET=your-secret-key
CLOUDINARY_CLOUD_NAME=your-cloud
CLOUDINARY_API_KEY=your-key
CLOUDINARY_API_SECRET=your-secret
```

**Frontend** (`.env`)
```
VITE_API_BASE_URL=http://localhost:5000/api
VITE_CLOUDINARY_CLOUD_NAME=your-cloud-name
```

See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for detailed instructions.

## 📖 API Documentation

### Authentication
```bash
POST /api/auth/register
POST /api/auth/login
GET /api/auth/profile
PUT /api/auth/profile
```

### Posts
```bash
GET /api/posts                   # Get all posts (paginated)
GET /api/posts/:slug             # Get single post
POST /api/posts                  # Create post
PUT /api/posts/:slug             # Update post
DELETE /api/posts/:slug          # Delete post
POST /api/posts/:slug/like       # Like/unlike post
POST /api/posts/:slug/bookmark   # Bookmark/unbookmark post
GET /api/posts/trending          # Get trending posts
```

### Comments
```bash
GET /api/comments/:postId        # Get comments for post
POST /api/comments               # Create comment
PUT /api/comments/:commentId     # Update comment
DELETE /api/comments/:commentId  # Delete comment
POST /api/comments/:commentId/like # Like comment
```

### Search
```bash
GET /api/search?q=keyword        # Full-text search
GET /api/search/filter           # Filter by category/tags
GET /api/search/categories       # Get all categories
GET /api/search/tags             # Get all tags
```

### Contact
```bash
POST /api/contact                # Contact form submission
```

### Newsletter
```bash
POST /api/newsletter/subscribe          # Subscribe with email (+optional name)
POST /api/newsletter/unsubscribe/:token # Unsubscribe by secure token
GET /api/newsletter/subscribers         # Admin-only subscriber list
```

Full API documentation available in [backend/README.md](./backend/README.md)

## 🔐 Authentication

Uses JWT (JSON Web Tokens) for secure authentication:
1. User registers with email & password
2. Password hashed with bcryptjs (10 salt rounds)
3. JWT token returned upon login
4. Token stored in localStorage
5. Axios interceptor adds token to all requests
6. Protected routes check JWT validity

## 🎨 Styling

- **Tailwind CSS** - Utility-first CSS framework
- **CSS Modules** - Component-scoped styles
- **Dark Mode** - Built-in theme switching
- **Responsive Design** - Mobile-first approach

## 📦 Key Dependencies

See `package.json` files for complete lists.

### Important Packages
- `express-validator` - Input validation
- `mongoose` - MongoDB ODM
- `axios` - HTTP client
- `date-fns` - Date formatting
- `react-router-dom` - Routing
- `tailwindcss` - Styling

## 🚀 Deployment

### Recommended Deployment Strategy
- **Frontend** → Vercel
- **Backend** → Render
- **Database** → MongoDB Atlas
- **Images** → Cloudinary
- **Cache** → Redis Cloud

### Production Deployment (Vercel + Render + Atlas)
1. Deploy backend on Render using `render.yaml` from repo root.
2. Set Render environment variables: `MONGO_URI`, `JWT_SECRET`, `CORS_ORIGIN`, `FRONTEND_URL`, `CONTACT_RECEIVER_EMAIL`, and optional `SMTP_EMAIL`, `SMTP_PASSWORD`.
3. Deploy frontend on Vercel from repo root using `vercel.json`.
4. Set Vercel env: `VITE_API_BASE_URL=https://your-render-service.onrender.com/api`.
5. Point `MONGO_URI` to your MongoDB Atlas cluster.
6. Verify API after deploy: `GET https://your-render-service.onrender.com/api/health`.

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed deployment steps.

## 🧪 Testing

### Backend Testing
```bash
# Test API with curl
curl http://localhost:5000/api/health

# Test with Postman
# Import API collection from docs/postman-collection.json
```

### Frontend Testing
```bash
# Manual testing in browser
# http://localhost:5173/

# Run linter
npm run lint
```

## 📝 Project Completion Status

| Phase | Task | Status |
|-------|------|--------|
| 1 | Backend Foundation | ✅ Complete |
| 2 | Auth & CRUD | ✅ Complete |
| 3 | Advanced Services | ✅ Complete |
| 4 | Frontend Setup | ✅ Complete |
| 5 | Frontend Pages | 🔄 In Progress |
| 6 | Admin Features | ⏳ Pending |
| 7 | Polish & Components | ⏳ Pending |
| 8 | Deployment | ⏳ Pending |

## 🆘 Troubleshooting

### Common Issues

**Backend won't start**
- Check if port 5000 is available
- Verify MongoDB connection string
- Run `npm install` to ensure dependencies

**Frontend won't compile**
- Clear node_modules: `rm -rf node_modules && npm install`
- Check Node.js version (16+ required)
- Verify .env file exists and is correct

**API calls failing**
- Ensure backend server is running
- Check VITE_API_BASE_URL in frontend .env
- Check browser console for exact error

See [SETUP_GUIDE.md](./SETUP_GUIDE.md#troubleshooting) for more help.

## 📚 Learning Resources

- [Vite Documentation](https://vitejs.dev/)
- [React Documentation](https://react.dev/)
- [Express.js Guide](https://expressjs.com/)
- [MongoDB University](https://university.mongodb.com/)
- [JWT Introduction](https://jwt.io/introduction)
- [Tailwind CSS](https://tailwindcss.com/docs)

## 🤝 Contributing

This is a template/starter project. Feel free to modify it for your needs.

### Development Workflow
1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Commit with clear messages
5. Push and create pull request

## 📄 License

MIT License - feel free to use this project for personal or commercial purposes.

## 👨‍💻 Author

Built as a production-ready blog platform starter template.

## 🎯 Next Steps

1. **Customize** - Modify branding, colors, and features
2. **Deploy** - Follow deployment guide for your hosting
3. **Extend** - Add more features like categories, tags, analytics
4. **Scale** - Optimize database indexes, add caching strategies
5. **Maintain** - Regular security updates and feature enhancements

---

**Questions?** Check [SETUP_GUIDE.md](./SETUP_GUIDE.md) or read the source code comments.

**Ready to build?** Start with `npm install` in both directories!
