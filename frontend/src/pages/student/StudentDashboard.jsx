import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  FileSpreadsheet,
  Sparkles,
} from "lucide-react";
import API from "../../services/api";
import { useAuth } from "../../hooks/useAuth";
import { StatusBadge } from "../../components/StatusBadge";
import { formatDate, formatDateTime, formatPackageLpa } from "../../utils/formatters";

export default function StudentDashboard() {
  const { user, studentRecord } = useAuth();
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);

  useEffect(() => {
    let active = true;
    async function loadOverview() {
      setLoading(true);
      const [jobsRes, appsRes, interviewsRes] = await Promise.allSettled([
        API.get("/student/jobs"),
        API.get("/student/my-applications"),
        API.get("/student/my-interviews"),
      ]);

      if (!active) return;

      if (jobsRes.status === "fulfilled") {
        setJobs(jobsRes.value.data?.jobs || []);
      }
      if (appsRes.status === "fulfilled") {
        setApplications(appsRes.value.data?.applications || []);
      }
      if (interviewsRes.status === "fulfilled") {
        setInterviews(interviewsRes.value.data?.interviews || []);
      }
      setLoading(false);
    }
    loadOverview();
    return () => {
      active = false;
    };
  }, []);

  const shortlistedOrSelected = applications.filter((a) =>
    ["shortlisted", "selected"].includes(String(a.status).toLowerCase())
  ).length;
  const upcomingInterviews = interviews.filter(
    (i) => String(i.status).toLowerCase() === "scheduled"
  );

  const stats = [
    {
      label: "Open Opportunities",
      value: jobs.length,
      icon: Briefcase,
      color: "bg-blue-50 text-blue-600",
      to: "/student/jobs",
    },
    {
      label: "My Applications",
      value: applications.length,
      icon: FileSpreadsheet,
      color: "bg-indigo-50 text-indigo-600",
      to: "/student/applications",
    },
    {
      label: "Shortlisted / Selected",
      value: shortlistedOrSelected,
      icon: Award,
      color: "bg-emerald-50 text-emerald-600",
      to: "/student/applications",
    },
    {
      label: "Scheduled Interviews",
      value: upcomingInterviews.length,
      icon: CalendarClock,
      color: "bg-amber-50 text-amber-600",
      to: "/student/interviews",
    },
  ];

  const greetingName = studentRecord?.full_name || user?.username || "Student";

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-blue-950 to-indigo-900 rounded-2xl p-6 sm:p-8 text-white shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Campus Placement Workspace
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {greetingName}
          </h1>
          <p className="text-slate-300 text-sm mt-1.5 max-w-2xl">
            Explore active recruitment drives, check your eligibility criteria, and stay on top of
            upcoming interview rounds.
          </p>
        </div>

        {studentRecord && (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-3 shrink-0">
            <div className="bg-white/10 backdrop-blur rounded-xl px-4 py-3 border border-white/10">
              <p className="text-[11px] uppercase tracking-wider text-blue-200">CGPA</p>
              <p className="text-lg font-bold tabular-nums mt-0.5">{studentRecord.cgpa}</p>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-xl px-4 py-3 border border-white/10">
              <p className="text-[11px] uppercase tracking-wider text-blue-200">Backlogs</p>
              <p className="text-lg font-bold tabular-nums mt-0.5">{studentRecord.backlogs}</p>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-xl px-4 py-3 border border-white/10">
              <p className="text-[11px] uppercase tracking-wider text-blue-200">Branch</p>
              <p className="text-lg font-bold mt-0.5">{studentRecord.branch}</p>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-xl px-4 py-3 border border-white/10">
              <p className="text-[11px] uppercase tracking-wider text-blue-200">Batch</p>
              <p className="text-lg font-bold tabular-nums mt-0.5">
                {studentRecord.graduation_year}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              to={stat.to}
              className="group bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md hover:border-blue-200 transition-all"
            >
              <div className="flex items-center justify-between">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${stat.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
              </div>
              <p className="text-3xl font-extrabold text-slate-900 tabular-nums mt-4">
                {loading ? "—" : stat.value}
              </p>
              <p className="text-sm font-medium text-slate-500 mt-1">{stat.label}</p>
            </Link>
          );
        })}
      </div>

      {/* Two-Column Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Applications */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Applications</h2>
              <p className="text-xs text-slate-500">Latest job submissions & current status</p>
            </div>
            <Link
              to="/student/applications"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              View all →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {loading ? (
              <div className="p-6 text-sm text-slate-400">Loading applications...</div>
            ) : applications.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-medium text-slate-600">No applications yet</p>
                <p className="text-xs text-slate-400 mt-1">
                  Browse open jobs to submit your first application.
                </p>
                <Link
                  to="/student/jobs"
                  className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition"
                >
                  Explore Jobs
                </Link>
              </div>
            ) : (
              applications.slice(0, 5).map((app) => (
                <div
                  key={app.application_id}
                  className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{app.company_name}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {app.job_role} • {formatPackageLpa(app.package_lpa)}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <StatusBadge status={app.status} />
                    <p className="text-[11px] text-slate-400">{formatDate(app.applied_at)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Upcoming Interviews */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Interview Schedule</h2>
              <p className="text-xs text-slate-500">Upcoming rounds and results</p>
            </div>
            <Link
              to="/student/interviews"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              View all →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {loading ? (
              <div className="p-6 text-sm text-slate-400">Loading interviews...</div>
            ) : interviews.length === 0 ? (
              <div className="p-8 text-center">
                <CheckCircle2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-600">No interviews scheduled yet</p>
                <p className="text-xs text-slate-400 mt-1">
                  Once shortlisted by an admin, interview rounds appear here.
                </p>
              </div>
            ) : (
              interviews.slice(0, 5).map((item) => (
                <div
                  key={item.interview_id}
                  className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {item.company_name} — {item.round_name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {formatDateTime(item.interview_date)} • {item.interview_mode}
                    </p>
                  </div>
                  <StatusBadge status={item.status} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
