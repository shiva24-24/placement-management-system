import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FileSpreadsheet } from "lucide-react";
import API from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { parseApiError } from "../../utils/errors";
import { formatDateTime, formatPackageLpa } from "../../utils/formatters";
import { StatusBadge } from "../../components/StatusBadge";
import { EmptyState } from "../../components/EmptyState";

const STATUS_TABS = ["all", "applied", "shortlisted", "selected", "rejected"];

export default function StudentApplications() {
  const toast = useToast();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    let active = true;
    async function loadApplications() {
      setLoading(true);
      try {
        const res = await API.get("/student/my-applications");
        if (active) {
          setApplications(res.data?.applications || []);
        }
      } catch (err) {
        const parsed = parseApiError(err, "Failed to load applications.");
        toast.error("Error loading applications", parsed.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadApplications();
    return () => {
      active = false;
    };
  }, [toast]);

  const counts = useMemo(() => {
    const map = { all: applications.length, applied: 0, shortlisted: 0, selected: 0, rejected: 0 };
    applications.forEach((app) => {
      const key = String(app.status || "").toLowerCase();
      if (key in map) map[key] += 1;
    });
    return map;
  }, [applications]);

  const filtered = useMemo(() => {
    if (activeTab === "all") return applications;
    return applications.filter((a) => String(a.status).toLowerCase() === activeTab);
  }, [applications, activeTab]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">My Applications</h1>
        <p className="text-sm text-slate-500 mt-1">
          Track the real-time status of every campus job you applied to.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize transition inline-flex items-center gap-2 border ${
                isActive
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <span>{tab}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[11px] tabular-nums ${
                  isActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-700"
                }`}
              >
                {counts[tab] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Table */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-sm text-slate-500">
          Loading your applications...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileSpreadsheet}
          title={activeTab === "all" ? "No applications submitted yet" : `No ${activeTab} applications`}
          description="Browse open campus drives and submit an application to track your progress here."
          action={
            <Link
              to="/student/jobs"
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition"
            >
              Browse Open Jobs
            </Link>
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-6">Company</th>
                  <th className="py-3.5 px-6">Role</th>
                  <th className="py-3.5 px-6">Package</th>
                  <th className="py-3.5 px-6">Applied On</th>
                  <th className="py-3.5 px-6 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((app) => (
                  <tr key={app.application_id} className="hover:bg-slate-50/70 transition">
                    <td className="py-4 px-6 font-bold text-slate-900">{app.company_name}</td>
                    <td className="py-4 px-6 text-slate-700">{app.job_role}</td>
                    <td className="py-4 px-6 font-semibold text-emerald-700 tabular-nums">
                      {formatPackageLpa(app.package_lpa)}
                    </td>
                    <td className="py-4 px-6 text-slate-500 text-xs">
                      {formatDateTime(app.applied_at)}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <StatusBadge status={app.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
