import {
  useCategoriesQuery,
  useHostelsQuery,
  useMyIssuesQuery,
  useNearbyIssuesQuery
} from "../api/hooks";
import type { UserResponse } from "../api/types";
import type { CampusId } from "../data/campuses";
import { MyReportsView } from "../components/student/MyReportsView";
import { ReportIssueView } from "../components/student/ReportIssueView";
import { StudentFeedView } from "../components/student/StudentFeedView";
import { StudentPixelBackdrop } from "../components/student/StudentPixelBackdrop";

export interface ReportQrPrefill {
  campusParam?: string;
  hostelParam?: string;
  floorParam?: number;
}

interface StudentPortalPageProps {
  user: UserResponse;
  activeCampusId: CampusId;
  activeTab: "nearby" | "report" | "my-reports";
  qrPrefill?: ReportQrPrefill;
  onNavigate: (path: string) => void;
  onInspect: (issueId: number) => void;
}

export function StudentPortalPage({
  user,
  activeCampusId,
  activeTab,
  qrPrefill,
  onNavigate,
  onInspect
}: StudentPortalPageProps) {
  const { data: hostels = [] } = useHostelsQuery();
  const { data: categories = [] } = useCategoriesQuery();
  const { data: nearby = [], isLoading: loadingNearby } = useNearbyIssuesQuery(false);
  const { data: myIssues = [], isLoading: loadingMy } = useMyIssuesQuery();

  return (
    <div className="relative min-h-[calc(100vh-5rem)]">
      <StudentPixelBackdrop activeCampusId={activeCampusId} />

      <div className="relative z-10 max-w-6xl mx-auto px-4 md:px-6 py-8">
        {activeTab === "nearby" && (
          <StudentFeedView
            user={user}
            activeCampusId={activeCampusId}
            issues={nearby}
            isLoading={loadingNearby}
            onInspect={onInspect}
            onGoReport={() => onNavigate("/report-issue")}
          />
        )}

        {activeTab === "report" && (
          <ReportIssueView
            user={user}
            activeCampusId={activeCampusId}
            hostels={hostels}
            categories={categories}
            openIssues={nearby}
            qrPrefill={qrPrefill}
            onCreated={() => onNavigate("/my-reports")}
          />
        )}

        {activeTab === "my-reports" && (
          <MyReportsView
            issues={myIssues}
            isLoading={loadingMy}
            onGoReport={() => onNavigate("/report-issue")}
          />
        )}
      </div>
    </div>
  );
}
