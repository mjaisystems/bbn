import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import AuthModal from './components/AuthModal';
import HomePage from './pages/HomePage';
import BusinessProfilePage from './pages/BusinessProfilePage';
import RegisterPage from './pages/RegisterPage';
import MyBusinessPage from './pages/MyBusinessPage';
import AdminPage from './pages/AdminPage';
import VacanciesPage from './pages/VacanciesPage';
import SupportPage from './pages/SupportPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-[#FFFDF9]">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/vacancies" element={<VacanciesPage />} />
              <Route path="/business/:id" element={<BusinessProfilePage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/my-business" element={<MyBusinessPage />} />
              <Route path="/support" element={<SupportPage />} />
              <Route path="/admin" element={<AdminPage />} />
            </Routes>
          </main>
          <footer className="border-t border-[#E8D7B9] bg-[#FBF4E9]/70 py-6 text-center text-xs text-[#6B4E3D]">
            <p className="font-semibold text-[#6B1D2F]">
              Bhudev Business Group • Brahmin Business Networking Directory
            </p>
            <p className="mt-1">
              100% Free Community Listing • Aadhaar Owner-Verified • Smart Full-Profile Search
            </p>
            <p className="mt-2">
              Website Created by{' '}
              <a
                href="https://www.mjaisystems.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#6B1D2F] underline hover:text-[#D97706]"
              >
                MJ AI Systems
              </a>
            </p>
          </footer>
          <AuthModal />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
