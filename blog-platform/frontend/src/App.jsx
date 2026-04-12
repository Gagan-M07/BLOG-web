import { BrowserRouter, Routes, Route } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import Home from "./pages/Home";
import TravelHome from "./pages/TravelHome";
import Post from "./pages/Post";
import CreatePost from "./pages/CreatePost";
import EditPost from "./pages/EditPost";
import Search from "./pages/Search";
import AuthorProfile from "./pages/AuthorProfile";
import AdminDashboard from "./pages/AdminDashboard";
import Profile from "./pages/Profile";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Login from "./pages/Login";
import SignUp from "./pages/SignUp";
import NotFound from "./pages/NotFound";
import NewsletterUnsubscribe from "./pages/NewsletterUnsubscribe";
import ProtectedRoute from "./components/RouteGuards/ProtectedRoute";
import PublicOnlyRoute from "./components/RouteGuards/PublicOnlyRoute";

function App() {
  return (
    <BrowserRouter>
      <MainLayout>
        <Routes>
          <Route path="/" element={<TravelHome />} />
          <Route path="/home" element={<Home />} />
          <Route path="/post/:slug" element={<Post />} />
          <Route
            path="/create"
            element={(
              <ProtectedRoute>
                <CreatePost />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/edit/:slug"
            element={(
              <ProtectedRoute>
                <EditPost />
              </ProtectedRoute>
            )}
          />
          <Route path="/search" element={<Search />} />
          <Route path="/author/:authorId" element={<AuthorProfile />} />
          <Route
            path="/dashboard"
            element={(
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/profile"
            element={(
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            )}
          />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/newsletter/unsubscribe" element={<NewsletterUnsubscribe />} />
          <Route
            path="/auth/login"
            element={(
              <PublicOnlyRoute>
                <Login />
              </PublicOnlyRoute>
            )}
          />
          <Route
            path="/auth/register"
            element={(
              <PublicOnlyRoute>
                <SignUp />
              </PublicOnlyRoute>
            )}
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </MainLayout>
    </BrowserRouter>
  );
}

export default App;
