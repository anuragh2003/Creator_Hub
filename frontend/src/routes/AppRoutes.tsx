import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import HomeFeed from "../modules/posts/pages/HomeFeed";
import CreatePost from "../modules/posts/pages/CreatePost";
import PostDetails from "../modules/posts/pages/PostDetails";
import MyPosts from "../modules/posts/pages/MyPosts";
import EditPost from "../modules/posts/pages/EditPost";
import SavedPosts from "../modules/saved/pages/SavedPosts";
import Explore from "../modules/discovery/pages/Explore";
import SearchResults from "../modules/discovery/pages/SearchResults";
import NotFound from "../pages/NotFound";
import ProtectedRoute from "../components/common/ProtectedRoute";
import { AuthProvider } from "../modules/auth/context/AuthContext";

const Login = lazy(() => import("../modules/auth/pages/Login"));
const LandingPage = lazy(() => import("../pages/LandingPage"));
const Register = lazy(() => import("../modules/auth/pages/Register"));
const ForgotPassword = lazy(() => import("../modules/auth/pages/ForgotPassword"));
const ResetPassword = lazy(() => import("../modules/auth/pages/ResetPassword"));
const Profile = lazy(() => import("../modules/auth/pages/Profile"));
const EditProfile = lazy(() => import("../modules/auth/pages/EditProfile"));

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<div className="route-loading" role="status">Opening your studio…</div>}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            <Route element={<MainLayout />}>
              <Route path="/feed" element={<HomeFeed />} />
              <Route path="/posts/create" element={<CreatePost />} />
              <Route
                path="/saved"
                element={<ProtectedRoute><SavedPosts /></ProtectedRoute>}
              />
              <Route
                path="/posts/mine"
                element={<ProtectedRoute><MyPosts /></ProtectedRoute>}
              />
              <Route
                path="/posts/:postId/edit"
                element={<ProtectedRoute><EditPost /></ProtectedRoute>}
              />
              <Route path="/posts/:postId" element={<PostDetails />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/search" element={<SearchResults />} />
              <Route
                path="/profile"
                element={<ProtectedRoute><Profile /></ProtectedRoute>}
              />
              <Route
                path="/profile/edit"
                element={<ProtectedRoute><EditProfile /></ProtectedRoute>}
              />
              <Route path="/users/:username" element={<Profile />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}
