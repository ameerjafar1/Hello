import { useState } from 'react'
import { AuthProvider } from './context/AuthContext.jsx'
import { useAuth } from './hooks/useAuth.js'
import { AuthPage } from './features/auth/pages/AuthPage.jsx'
import { AppShell } from './components/layout/AppShell.jsx'
import { OverviewPage } from './features/dashboard/OverviewPage.jsx'
import { CarbonPage } from './features/carbon/CarbonPage.jsx'
import { GoalsPage } from './features/goals/GoalsPage.jsx'
import { PracticesPage } from './features/practices/PracticesPage.jsx'
import { CommunityPage } from './features/community/CommunityPage.jsx'
import { OrganizationPage } from './features/organization/OrganizationPage.jsx'

function AppContent() {
  const { isAuthenticated, initializing, user } = useAuth()
  const [activeTab, setActiveTab] = useState('overview')
  const [notificationRefreshKey, setNotificationRefreshKey] = useState(0)

  if (initializing || !isAuthenticated) {
    return <AuthPage />
  }

  const isSuperAdmin = user?.role === 'super_admin'
  const currentTab = isSuperAdmin ? 'organization' : activeTab

  return (
    <AppShell
      activeTab={currentTab}
      onTabChange={setActiveTab}
      notificationRefreshKey={notificationRefreshKey}
    >
      {isSuperAdmin ? (
        <OrganizationPage />
      ) : (
        <>
          {currentTab === 'overview' && <OverviewPage onNavigate={setActiveTab} />}
          {currentTab === 'carbon' && <CarbonPage />}
          {currentTab === 'goals' && (
            <GoalsPage onGoalCompleted={() => setNotificationRefreshKey((k) => k + 1)} />
          )}
          {currentTab === 'practices' && <PracticesPage />}
          {currentTab === 'community' && <CommunityPage />}
          {currentTab === 'organization' && <OrganizationPage />}
        </>
      )}
    </AppShell>
  )
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App
