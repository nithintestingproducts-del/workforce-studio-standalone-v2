import { Navigate, Route, Routes } from 'react-router-dom';
import Shell from './Shell';
import Home from './pages/Home';
import Placeholder from './pages/Placeholder';
import Digits from './pages/Digits';
import Integrations from './pages/Integrations';
import CustomIntegration from './pages/CustomIntegration';
import Monitor from './pages/Monitor';
import Usage, { UsageDigit } from './pages/Usage';
import Admin, { AdminEdit } from './pages/Admin';
import Decoded from './pages/Decoded';

/** The standalone Workforce Studio, at /standalone. It stands apart from the Freshservice navigation and the /discover Studio. */
export default function StandaloneApp() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Navigate to="home" replace />} />
        <Route path="home" element={<Home />} />
        <Route path="monitor/*" element={<Monitor />} />
        <Route path="usage" element={<Usage />} />
        <Route path="usage/:digitId" element={<UsageDigit />} />
        <Route path="admin" element={<Admin />} />
        <Route path="admin/:digitId" element={<AdminEdit />} />
        <Route path="chat" element={<Placeholder title="Chat" lede="Talk to your Digits. Ask for a report, give an instruction, or have one set something up." />} />
        <Route path="approvals" element={<Placeholder title="Approvals" lede="Answer your Digits' questions and approve what they ask to do." />} />
        <Route path="integrations" element={<Integrations />} />
        <Route path="integrations/custom" element={<CustomIntegration />} />
        <Route path="digits" element={<Digits />} />
        <Route path="automations" element={<Placeholder title="Automations" lede="What wakes a Digit, and what it may do on its own." />} />
        {/* Settings is a dialog opened from the navigation; its old address goes Home. */}
        <Route path="story/found" element={<Decoded />} />
        <Route path="story/workforce" element={<Placeholder title="Recommended workforce" lede="The Digits we recommend for your tickets." />} />
        <Route path="settings" element={<Navigate to="/standalone/home" replace />} />
        <Route path="*" element={<Navigate to="home" replace />} />
      </Route>
    </Routes>
  );
}
