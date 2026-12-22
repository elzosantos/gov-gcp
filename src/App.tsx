import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { HomePage } from '@/pages/HomePage';
import { FinOpsPage } from '@/pages/FinOpsPage';
import { ComputePage } from '@/pages/ComputePage';
import { GkePage } from '@/pages/GkePage';
import { SqlPage } from '@/pages/SqlPage';
import { StoragePage } from '@/pages/StoragePage';
import { AiPlatformPage } from '@/pages/AiPlatformPage';
import { GeminiLicensesPage } from '@/pages/GeminiLicensesPage';
import { IamPage } from '@/pages/IamPage';
import { SecretsPage } from '@/pages/SecretsPage';
import { NetworkVitalsPage } from '@/pages/NetworkVitalsPage';
import { DataSyncPage } from '@/pages/DataSyncPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { SettingsPage } from '@/pages/SettingsPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/finops" element={<FinOpsPage />} />
          <Route path="/compute" element={<ComputePage />} />
          <Route path="/gke" element={<GkePage />} />
          <Route path="/sql" element={<SqlPage />} />
          <Route path="/storage" element={<StoragePage />} />
          <Route path="/ai-platform" element={<AiPlatformPage />} />
          <Route path="/gemini-licenses" element={<GeminiLicensesPage />} />
          <Route path="/iam" element={<IamPage />} />
          <Route path="/secrets" element={<SecretsPage />} />
          <Route path="/network-vitals" element={<NetworkVitalsPage />} />
          <Route path="/data-sync" element={<DataSyncPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
