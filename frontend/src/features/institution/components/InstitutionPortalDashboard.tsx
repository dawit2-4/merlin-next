'use client';

import React from 'react';
import { InstitutionProvider, useInstitution } from '@/store/InstitutionContext';
import { Sidebar } from '@/components/layout/SideBar';
import { TopBar } from '@/components/layout/TopBar';
import { QuickEnrollModal } from '@/components/modal/QuickEnrollModal';
import { CreateClassModal } from '@/components/modal/CreateClassModal';
import { ToastContainer } from '@/components/shared/ToastContainer';
import { OverviewDashboard } from '@/features/dashboard/OverviewDahboard';
import { AcademicDashboard } from '@/features/dashboard/AcademicDahboard';
import { AllLearnersView } from '@/features/learners/AllLearnersView';
import { AddLearnerView } from '@/features/learners/AddLearnersView';
import { EditLearnerView } from '@/features/learners/EditLearnersView';
import { LearnerProfileView } from '@/features/learners/LearnerProfileView';
import { AllEducatorsView } from '@/features/educators/AllEducatorsView';
import { AddEducatorView } from '@/features/educators/AddEducatorsView';
import { EditEducatorView } from '@/features/educators/EditEducatorView';
import { EducatorProfileView } from '@/features/educators/EducatorProfileView';
import { ContentCatalogueView } from '@/features/content/ContentCatalogueView';
import { CreateModuleView } from '@/features/content/CreateModuleView';
import { ReviewQueueView } from '@/features/content/ReviewQueueView';
import { ClassesStructureView } from '@/features/institution/ClassStructureView';
import { AnalyticsView } from '@/features/institution/AnalyticsView';
import { ReportsView } from '@/features/institution/ReportsView';
import { VerificationView } from '@/features/institution/VerificationView';
import { SettingsView } from '@/features/institution/Setting';

function InstitutionPortalContent() {
  const { activeView, selectedLearnerId, selectedEducatorId } = useInstitution();

  const renderActiveView = () => {
    switch (activeView) {
      case 'overview':
        return <OverviewDashboard />;
      case 'academic-dashboard':
        return <AcademicDashboard />;
      case 'learners-all':
        return <AllLearnersView />;
      case 'learners-add':
        return <AddLearnerView />;
      case 'learners-edit':
        return <EditLearnerView key={selectedLearnerId} />;
      case 'learners-profile':
        return <LearnerProfileView />;
      case 'educators-all':
        return <AllEducatorsView />;
      case 'educators-add':
        return <AddEducatorView />;
      case 'educators-edit':
        return <EditEducatorView key={selectedEducatorId} />;
      case 'educators-profile':
        return <EducatorProfileView />;
      case 'content-all':
        return <ContentCatalogueView />;
      case 'content-add':
        return <CreateModuleView />;
      case 'content-review':
        return <ReviewQueueView />;
      case 'classes':
        return <ClassesStructureView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'reports':
        return <ReportsView />;
      case 'verification':
        return <VerificationView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <OverviewDashboard />;
    }
  };

  return (
    <div className="min-h-screen flex bg-light-canvas text-light-on-canvas font-portal">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar />
        <main className="flex-1 p-4 lg:p-6 w-full max-w-[1440px] mx-auto">
          {renderActiveView()}
        </main>
      </div>
      <QuickEnrollModal />
      <CreateClassModal />
      <ToastContainer />
    </div>
  );
}

/**
 * Institution admin portal shell wrapping the new dashboard views and state provider.
 */
export function InstitutionPortalDashboard() {
  return (
    <InstitutionProvider>
      <InstitutionPortalContent />
    </InstitutionProvider>
  );
}
