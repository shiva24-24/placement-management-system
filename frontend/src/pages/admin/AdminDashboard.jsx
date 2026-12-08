import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Plus,
  ShieldCheck,
  Users,
} from "lucide-react";
import API from "../../services/api";
import { useAuth } from "../../hooks/useAuth";
import { getTrackedInterviews, getTrackedJobs, syncTrackedJobs } from "../../utils/adminRegistry";

export default function AdminDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [totalStudents, setTotalStudents] = useState(0);
  const [studentsSample, setStudentsSample] = useState([]);
  const [trackedJobs, setTrackedJobs] = useState(() => getTrackedJobs());
  const [trackedInterviews] = useState(() => getTrackedInterviews());

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const [studentsRes, jobsRes] = await Promise.allSettled([
        API.get("/admin/students", { params: { page: 1, limit: 100 } }),
        API.get("/admin/jobs"),
      ]);
      if (!active) return;

      if (studentsRes.status === "fulfilled") {
        setTotalStudents(studentsRes.value.data?.total_students ?? 0);
        setStudentsSample(studentsRes.value.data?.students || []);
      }
      if (jobsRes.status === "fulfilled") {
        setTrackedJobs(syncTrackedJobs(jobsRes.value.data?.jobs || []));
      }
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const analytics = useMemo(() => {
    if (studentsSample.length === 0) {
      return { avgCgpa: "0.00", zeroBacklogs: 0, branches: [] };
    }
    const sumCgpa = studentsSample.reduce((acc, s) => acc + (Number(s.cgpa) || 0), 0);
    const zeroBacklogs = studentsSample.filter((s) => Number(s.backlogs) === 0).length;

    const branchMap = {};
    studentsSample.forEach((s) => {
      const b = s.branch || "Other";
      branchMap[b] = (branchMap[b] || 0) + 1;
    });
    const branches = Object.entries(branchMap)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({
        name,
        count,
        pct: Math.round((count / studentsSample.length) * 100),
      }));

    return {
      avgCgpa: (sumCgpa / studentsSample.length).toFixed(2),
      zeroBacklogs,
      branches,
    };
  }, [studentsSample]);

  const cards = [
    {
      label: "Registered Students",
      value: totalStudents,
      icon: Users,
      color: "bg-blue-50 text-blue-600",
      to: "/admin/students",
    },
    {
      label: "Average CGPA (Sample)",
      value: loading ? "—" : analytics.avgCgpa,
      icon: Award,
      color: "bg-indigo-50 text-indigo-600",
      to: "/admin/students",
    },
    {
      label: "Zero-Backlog Students",
      value: loading ? "—" : analytics.zeroBacklogs,
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600",
      to: "/admin/students",
    },
    {
      label: "Tracked Job Drives",
      value: trackedJobs.length,
      icon: Briefcase,
      color: "bg-amber-50 text-amber-600",
      to: "/admin/jobs",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 rounded-2xl p-6 sm:p-8 text-white shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-semibold mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            Placement Cell Admin Console
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome, {user?.username || "Administrator"}
          </h1>
          <p className="text-slate-300 text-sm mt-1.5 max-w-2xl">
            Manage student eligibility cohorts, publish company drives, shortlist candidates, and
            coordinate interview rounds.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/jobs"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Post New Job Drive
          </Link>
          <Link
            to="/admin/applications"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold transition"
          >
            <ClipboardCheck className="w-4 h-4" />
            Review Applications
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className="group bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md hover:border-blue-200 transition-all"
            >
              <div className="flex items-center justify-between">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${card.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
              </div>
              <p className="text-3xl font-extrabold text-slate-900 tabular-nums mt-4">
                {loading && card.label === "Registered Students" ? "—" : card.value}
              </p>
              <p className="text-sm font-medium text-slate-500 mt-1">{card.label}</p>
            </Link>
          );
        })}
      </div>

      {/* Analytics + Quick Workflows */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Branch Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Student Cohort by Branch</h2>
              <p className="text-xs text-slate-500">
                Distribution across registered campus candidates
              </p>
            </div>
            <Link
              to="/admin/students"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Directory →
            </Link>
          </div>

          {loading ? (
            <p className="text-sm text-slate-400">Loading branch metrics...</p>
          ) : analytics.branches.length === 0 ? (
            <p className="text-sm text-slate-500">No students registered yet.</p>
          ) : (
            <div className="space-y-4">
              {analytics.branches.map((branch) => (
                <div key={branch.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-700">{branch.name}</span>
                    <span className="text-slate-500 tabular-nums">
                      {branch.count} students ({branch.pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all"
                      style={{ width: `${branch.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Placement Workflow Shortcuts */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Placement Operations</h2>
            <p className="text-xs text-slate-500">
              End-to-end hiring workflow actions for your placement team
            </p>
          </div>

          <div className="space-y-3">
            <Link
              to="/admin/jobs"
              className="flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">Create & Publish Job Drives</p>
                  <p className="text-xs text-slate-500">
                    Define eligibility criteria and publish openings to students
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>

            <Link
              to="/admin/applications"
              className="flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <ClipboardCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">Shortlist & Select Applicants</p>
                  <p className="text-xs text-slate-500">
                    Review applicants per Job ID and update application status
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>

            <Link
              to="/admin/interviews"
              className="flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CalendarClock className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Schedule Interviews & Record Results
                  </p>
                  <p className="text-xs text-slate-500">
                    {trackedInterviews.length} interviews tracked in this workspace
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
