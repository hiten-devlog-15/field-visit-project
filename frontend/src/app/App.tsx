import { BrowserRouter, Routes, Route, Navigate } from 'react-router';
import { Toaster } from 'sonner';
import { LoginScreen } from './components/LoginScreen';
import { CustomerDashboard } from './components/CustomerDashboard';
import { LogWasteForm } from './components/LogWasteForm';
import { ProcessingDashboard } from './components/ProcessingDashboard';
import { TrackScreen } from './components/TrackScreen';
import { EcoTipsScreen } from './components/EcoTipsScreen';
import { ProfileScreen } from './components/ProfileScreen';


export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen">
        <Routes>
          <Route path="/" element={<LoginScreen />} />
          <Route path="/customer" element={<CustomerDashboard />} />
          <Route path="/log-waste" element={<LogWasteForm />} />
          <Route path="/track" element={<TrackScreen />} />
          <Route path="/eco-tips" element={<EcoTipsScreen />} />
          <Route path="/profile" element={<ProfileScreen />} />
          <Route path="/processor" element={<ProcessingDashboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster position="top-center" richColors />
      </div>
    </BrowserRouter>
  );
}