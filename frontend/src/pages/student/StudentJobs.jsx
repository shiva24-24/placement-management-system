import { useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Filter,
  IndianRupee,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import API from "../../services/api";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { parseApiError } from "../../utils/errors";
import { daysUntil, formatDate, formatPackageLpa } from "../../utils/formatters";
import { EmptyState } from "../../components/EmptyState";
import { Modal } from "../../components/Modal";

function checkEligibility(job, student) {
  if (!student) return { known: false, eligible: true, reasons: [] };
  const reasons = [];
  if (Number(student.cgpa) < Number(job.min_cgpa)) {
    reasons.push(`Requires CGPA ≥ ${job.min_cgpa} (yours: ${student.cgpa})`);
  }
  if (Number(student.backlogs) > Number(job.max_backlogs)) {
    reasons.push(`Max ${job.max_backlogs} backlogs allowed (yours: ${student.backlogs})`);
  }
  if (Number(student.graduation_year) !== Number(job.graduation_year)) {
    reasons.push(`For ${job.graduation_year} batch (yours: ${student.graduation_year})`);
  }
  return { known: true, eligible: reasons.length === 0, reasons };
}

export default function StudentJobs() {
  const { studentRecord } = useAuth();
  const toast = useToast();

  const [jobs, setJobs] = useState([]);
  const [appliedJobIds, setAppliedJobIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [applyingId, setApplyingId] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);

  const [search, setSearch] = useState("");
  const [onlyEligible, setOnlyEligible] = useState(false);
  const [sortBy, setSortBy] = useState("deadline");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [jobsRes, appsRes] = await Promise.all([
          API.get("/student/jobs"),
          API.get("/student/my-applications"),
        ]);
        if (!active) return;
        setJobs(jobsRes.data?.jobs || []);
        const ids = new Set((appsRes.data?.applications || []).map((a) => Number(a.job_id)));
        setAppliedJobIds(ids);
      } catch (err) {
        if (!active) return;
        const parsed = parseApiError(err, "Unable to fetch job openings.");
        toast.error("Failed to load jobs", parsed.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [toast]);

  const handleApply = async (job) => {
    setApplyingId(job.id);
    try {
      const res = await API.post(`/student/jobs/${job.id}/apply`);
      toast.success(
        "Application submitted!",
        `${res.data.company_name} — status: ${res.data.status}`
      );
      setAppliedJobIds((prev) => new Set(prev).add(Number(job.id)));
      if (selectedJob?.id === job.id) {
        setSelectedJob(null);
      }
    } catch (err) {
      const parsed = parseApiError(err, "Could not submit application.");
      toast.error(parsed.message, null, parsed.reasons);
    } finally {
      setApplyingId(null);
    }
  };

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs
      .filter((job) => {
        if (q) {
          const matchesText =
            job.company_name?.toLowerCase().includes(q) ||
            job.job_role?.toLowerCase().includes(q) ||
            job.description?.toLowerCase().includes(q);
          if (!matchesText) return false;
        }
        if (onlyEligible) {
          return checkEligibility(job, studentRecord).eligible;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "package_desc") {
          return Number(b.package_lpa) - Number(a.package_lpa);
        }
        return new Date(a.deadline) - new Date(b.deadline);
      });
  }, [jobs, search, onlyEligible, sortBy, studentRecord]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Job Openings</h1>
          <p className="text-sm text-slate-500 mt-1">
            Published campus recruitment drives open for applications.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700 self-start sm:self-auto">
          <Briefcase className="w-3.5 h-3.5 text-blue-600" />
          {filteredJobs.length} {filteredJobs.length === 1 ? "Drive" : "Drives"} Available
        </span>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search company, role, or skills..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-10 pr-4 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {studentRecord && (
            <button
              type="button"
              onClick={() => setOnlyEligible((prev) => !prev)}
              className={`h-10 px-3.5 rounded-xl text-xs font-semibold border transition inline-flex items-center gap-2 ${
                onlyEligible
                  ? "bg-blue-50 border-blue-200 text-blue-700"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              Eligible for me only
            </button>
          )}

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none focus:border-blue-500"
          >
            <option value="deadline">Sort: Earliest Deadline</option>
            <option value="package_desc">Sort: Highest Package (LPA)</option>
          </select>
        </div>
      </div>

      {/* Jobs Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="bg-white rounded-2xl border border-slate-200 p-6 h-56 animate-pulse"
            >
              <div className="h-5 w-1/3 bg-slate-200 rounded mb-3" />
              <div className="h-4 w-1/2 bg-slate-100 rounded mb-6" />
              <div className="h-16 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : filteredJobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No matching job openings"
          description="There are currently no published jobs matching your search or filter criteria."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredJobs.map((job) => {
            const isApplied = appliedJobIds.has(Number(job.id));
            const eligibility = checkEligibility(job, studentRecord);
            const remaining = daysUntil(job.deadline);

            return (
              <div
                key={job.id}
                className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 shrink-0">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-slate-900 truncate">
                          {job.job_role}
                        </h3>
                        <p className="text-sm font-medium text-slate-600 truncate">
                          {job.company_name}
                        </p>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold tabular-nums shrink-0">
                      <IndianRupee className="w-3.5 h-3.5" />
                      {formatPackageLpa(job.package_lpa)}
                    </span>
                  </div>

                  <p className="text-sm text-slate-600 mt-4 line-clamp-2 leading-relaxed">
                    {job.description}
                  </p>

                  {/* Criteria Pills */}
                  <div className="flex flex-wrap gap-2 mt-4">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium tabular-nums">
                      Min CGPA: {job.min_cgpa}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium tabular-nums">
                      Max Backlogs: {job.max_backlogs}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium tabular-nums">
                      Batch: {job.graduation_year}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
                      <Calendar className="w-3 h-3 text-slate-500" />
                      Due {formatDate(job.deadline)}
                      {remaining !== null && remaining <= 3 && remaining >= 0 && (
                        <span className="text-amber-600 font-semibold ml-1">
                          ({remaining === 0 ? "Today" : `${remaining}d left`})
                        </span>
                      )}
                    </span>
                  </div>

                  {/* Eligibility Hint */}
                  {eligibility.known && (
                    <div className="mt-4">
                      {eligibility.eligible ? (
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <ShieldCheck className="w-4 h-4" />
                          You meet all eligibility criteria
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200/80 text-xs text-amber-800 space-y-0.5">
                          <div className="flex items-center gap-1.5 font-semibold">
                            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                            Not eligible:
                          </div>
                          {eligibility.reasons.map((reason, idx) => (
                            <p key={idx} className="pl-5">
                              • {reason}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedJob(job)}
                    className="text-xs font-semibold text-slate-600 hover:text-blue-600 transition"
                  >
                    View full description
                  </button>

                  {isApplied ? (
                    <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      Applied
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={applyingId === job.id || (eligibility.known && !eligibility.eligible)}
                      onClick={() => handleApply(job)}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {applyingId === job.id ? "Applying..." : "Apply Now"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Job Details Modal */}
      <Modal
        open={Boolean(selectedJob)}
        onClose={() => setSelectedJob(null)}
        title={selectedJob?.job_role}
        subtitle={selectedJob ? `${selectedJob.company_name} • ${formatPackageLpa(selectedJob.package_lpa)}` : ""}
        maxWidth="max-w-xl"
      >
        {selectedJob && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <p className="text-[11px] text-slate-500 uppercase font-semibold">Min CGPA</p>
                <p className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                  {selectedJob.min_cgpa}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <p className="text-[11px] text-slate-500 uppercase font-semibold">Max Backlogs</p>
                <p className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                  {selectedJob.max_backlogs}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <p className="text-[11px] text-slate-500 uppercase font-semibold">Batch</p>
                <p className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                  {selectedJob.graduation_year}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <p className="text-[11px] text-slate-500 uppercase font-semibold">Deadline</p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  {formatDate(selectedJob.deadline)}
                </p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Role Description
              </h4>
              <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                {selectedJob.description}
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
              {appliedJobIds.has(Number(selectedJob.id)) ? (
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-sm font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  Already Applied
                </span>
              ) : (
                <button
                  type="button"
                  disabled={applyingId === selectedJob.id}
                  onClick={() => handleApply(selectedJob)}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {applyingId === selectedJob.id ? "Submitting..." : "Submit Application"}
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
