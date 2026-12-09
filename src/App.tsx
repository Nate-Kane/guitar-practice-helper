import { FC } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import PracticesPage from './pages/PracticesPage';
import AdminPage from './pages/AdminPage';
import BusinessPage from './pages/admin/BusinessPage';
import ContentPage from './pages/admin/ContentPage';
import ProgressionsPage from './pages/admin/ProgressionsPage';
import StudentsPage from './pages/admin/StudentsPage';
import PracticePage from './pages/PracticePage';
import GuidedLessonsPage from './pages/GuidedLessonsPage';
import MandolinPage from './pages/MandolinPage';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AdminGate from './components/admin/AdminGate';

const App: FC = () => {
  return (
    <Router>
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-grow bg-stone-50">
          <Routes>
            <Route path="/" element={<PracticesPage />} />
            <Route path="/practices" element={<PracticesPage />} />
            <Route path="/practice/:slugOrId" element={<PracticePage />} />
            <Route path="/guided-lessons" element={<GuidedLessonsPage />} />
            <Route path="/mandolin" element={<MandolinPage />} />
            <Route path="/admin" element={<AdminGate />}>
              <Route index element={<AdminPage />} />
              <Route path="business" element={<BusinessPage />} />
              <Route path="students" element={<StudentsPage />} />
              <Route path="content" element={<ContentPage />} />
              <Route path="progressions" element={<ProgressionsPage />} />
            </Route>
          </Routes>
        </div>
        <Footer />
      </div>
    </Router>
  );
};

export default App;
