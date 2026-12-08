import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CalendarPlus, ClipboardCheck, Search } from "lucide-react";
import API from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { parseApiError } from "../../utils/errors";
import { formatDateTime } from "../../utils/formatters";
import {
  getTrackedJobs,
  syncTrackedJobs,
  upsertTrackedInterview,
  upsertTrackedJob,
} from "../../utils/adminRegistry";
import { StatusBadge } from "../../components/StatusBadge";
import { EmptyState } from "../../components/EmptyState";
import { Modal } from "../../components/Modal";

const FILTER_STATUSES = ["all", "applied", "shortlisted", "selected", "rejected"];

export default function AdminApplications() {
  const { jobId: routeJobId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [trackedJobs, setTrackedJobs] = useState(() => getTrackedJobs());
  const [jobIdInput, setJobIdInput] = useState(
    routeJobId || (trackedJobs[0]?.job_id ? String(trackedJobs[0].job_id) : "")
  );

  const [jobInfo, setJobInfo] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [statusFilter, setStatusFilter] = useState("all");
  const [updatingAppId, setUpdatingAppId] = useState(null);

  // Interview Modal state
  const [scheduleTarget, setScheduleTarget] = useState(null);
  const [interviewForm, setInterviewForm] = useState({
    round_name: "Technical Round 1",
    interview_date: "",
    interview_mode: "Online",
    meeting_link: "",
  });
  const [scheduling, setScheduling] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadJobsList() {
      try {
        const res = await API.get("/admin/jobs");
        if (!active) return;
        const synced = syncTrackedJobs(res.data?.jobs || []);
        setTrackedJobs(synced);
        if (!routeJobId && !jobIdInput && synced[0]?.job_id) {
          setJobIdInput(String(synced[0].job_id));
        }
      } catch {
        // Keep cached jobs on failure
      }
    }
    loadJobsList();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const targetId = routeJobId || (trackedJobs[0]?.job_id ? String(trackedJobs[0].job_id) : "");
    const numericId = Number(targetId);
    if (!numericId || numericId < 1) return;

    let active = true;
    async function load() {
      try {
        const res = await API.get(`/admin/jobs/${numericId}/applications`);
        if (!active) return;
        setJobIdInput(String(numericId));
        setJobInfo({
          job_id: res.data.job_id,
          company_name: res.data.company_name,
          job_role: res.data.job_role,
          total_applications: res.data.total_applications,
        });
        setApplications(res.data.applications || []);
        const updatedJobs = upsertTrackedJob({
          job_id: res.data.job_id,
          company_name: res.data.company_name,
          job_role: res.data.job_role,
        });
        setTrackedJobs(updatedJobs);
      } catch (err) {
        if (!active) return;
        setJobInfo(null);
        setApplications([]);
        const parsed = parseApiError(err, "Could not fetch job applications.");
        toast.error("Failed to load applications", parsed.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeJobId, refreshTick]);

  const handleLoadSubmit = (e) => {
    e.preventDefault();
    const numericId = Number(jobIdInput);
    if (!numericId || numericId < 1) return;
    setLoading(true);
    if (String(numericId) === String(routeJobId)) {
      setRefreshTick((t) => t + 1);
    } else {
      navigate(`/admin/jobs/${numericId}/applications`);
    }
  };

  const handleStatusChange = async (applicationId, newStatus) => {
    setUpdatingAppId(applicationId);
    try {
      const res = await API.put(`/admin/applications/${applicationId}/status`, {
        status: newStatus,
      });
      setApplications((prev) =>
        prev.map((app) =>
          app.application_id === applicationId
            ? { ...app, application_status: res.data.status }
            : app
        )
      );
      toast.success(
        "Status updated",
        `${res.data.Student_full_name} marked as ${res.data.status}.`
      );
    } catch (err) {
      const parsed = parseApiError(err, "Failed to update application status.");
      toast.error("Status update failed", parsed.message);
    } finally {
      setUpdatingAppId(null);
    }
  };

  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    if (!scheduleTarget) return;
    setScheduling(true);
    try {
      const payload = {
        application_id: scheduleTarget.application_id,
        round_name: interviewForm.round_name.trim(),
        interview_date: new Date(interviewForm.interview_date).toISOString(),
        interview_mode: interviewForm.interview_mode,
        meeting_link: interviewForm.meeting_link.trim() || null,
      };
      const res = await API.post("/admin/interviews", payload);
      upsertTrackedInterview({
        interview_id: res.data.interview_id,
        application_id: scheduleTarget.application_id,
        student_name: scheduleTarget.full_name,
        roll_number: scheduleTarget.roll_number,
        company_name: jobInfo?.company_name,
        job_role: jobInfo?.job_role,
        round_name: payload.round_name,
        interview_date: payload.interview_date,
        interview_mode: payload.interview_mode,
        meeting_link: payload.meeting_link,
        status: "scheduled",
      });
      toast.success(
        "Interview scheduled",
        `Interview #${res.data.interview_id} created for ${scheduleTarget.full_name}.`
      );
      setScheduleTarget(null);
    } catch (err) {
      const parsed = parseApiError(err, "Could not schedule interview.");
      toast.error("Scheduling failed", parsed.message, parsed.reasons);
    } finally {
      setScheduling(false);
    }
  };

  const filteredApplications = useMemo(() => {
    if (statusFilter === "all") return applications;
    return applications.filter(
      (a) => String(a.application_status).toLowerCase() === statusFilter
    );
  }, [applications, statusFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Applications & Shortlisting
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Load applicants by Job ID, update hiring decisions, and schedule shortlisted candidates.
        </p>
      </div>

      {/* Job Selector */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col lg:flex-row lg:items-center gap-3">
        {trackedJobs.length > 0 && (
          <select
            value={jobIdInput}
            onChange={(e) => {
              const val = e.target.value;
              setJobIdInput(val);
              if (val) navigate(`/admin/jobs/${val}/applications`);
            }}
            className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 outline-none focus:border-blue-500 lg:w-72"
          >
            <option value="">Select tracked job...</option>
            {trackedJobs.map((j) => (
              <option key={j.job_id} value={String(j.job_id)}>
                #{j.job_id} — {j.company_name} ({j.job_role})
              </option>
            ))}
          </select>
        )}

        <form onSubmit={handleLoadSubmit} className="flex flex-1 items-center gap-2.5">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="number"
              min="1"
              placeholder="Enter Job ID (e.g. 1)"
              value={jobIdInput}
              onChange={(e) => setJobIdInput(e.target.value)}
              className="w-full h-10 pl-10 pr-4 rounded-xl border border-slate-200 text-sm tabular-nums outline-none focus:border-blue-500"
            />
          </div>
          <button
            type="submit"
            disabled={!jobIdInput || loading}
            className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-xs font-semibold transition disabled:opacity-50"
          >
            {loading ? "Loading..." : "Load Applications"}
          </button>
        </form>
      </div>

      {/* Loaded Job Banner */}
      {jobInfo && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
              JOB #{jobInfo.job_id}
            </span>
            <h2 className="text-lg font-bold text-slate-900">
              {jobInfo.company_name} — {jobInfo.job_role}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {jobInfo.total_applications} total applications received
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {FILTER_STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border transition ${
                  statusFilter === st
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Applications Table */}
      {!jobInfo && !loading ? (
        <EmptyState
          icon={ClipboardCheck}
          title="Select or enter a Job ID"
          description="Choose a job from your tracked drives or enter any Job ID above to view and manage student applications."
        />
      ) : loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-sm text-slate-500">
          Loading applicants...
        </div>
      ) : filteredApplications.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No applications to display"
          description="No candidates match the selected status filter for this job drive."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">App ID</th>
                  <th className="py-3.5 px-5">Candidate</th>
                  <th className="py-3.5 px-5">Branch / Batch</th>
                  <th className="py-3.5 px-5">CGPA / Backlogs</th>
                  <th className="py-3.5 px-5">Applied</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredApplications.map((app) => {
                  const statusLower = String(app.application_status).toLowerCase();
                  return (
                    <tr key={app.application_id} className="hover:bg-slate-50/70 transition">
                      <td className="py-4 px-5 font-mono text-xs text-slate-500">
                        #{app.application_id}
                      </td>
                      <td className="py-4 px-5">
                        <p className="font-bold text-slate-900">{app.full_name}</p>
                        <p className="text-xs text-slate-500 font-mono">{app.roll_number}</p>
                      </td>
                      <td className="py-4 px-5 text-xs text-slate-700">
                        {app.branch} • {app.graduation_year}
                      </td>
                      <td className="py-4 px-5 text-xs tabular-nums">
                        <span className="font-bold text-blue-700">{app.cgpa} CGPA</span>
                        <span className="text-slate-400"> • </span>
                        <span className="text-slate-600">{app.backlogs} backlogs</span>
                      </td>
                      <td className="py-4 px-5 text-xs text-slate-500">
                        {formatDateTime(app.applied_at)}
                      </td>
                      <td className="py-4 px-5">
                        <StatusBadge status={app.application_status} />
                      </td>
                      <td className="py-4 px-5">
                        <div className="flex items-center justify-end gap-2">
                          <select
                            aria-label={`Update status for ${app.full_name}`}
                            disabled={updatingAppId === app.application_id}
                            value={statusLower === "applied" ? "" : statusLower}
                            onChange={(e) => {
                              if (e.target.value) {
                                handleStatusChange(app.application_id, e.target.value);
                              }
                            }}
                            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none focus:border-blue-500 disabled:opacity-50"
                          >
                            <option value="" disabled>
                              Set status...
                            </option>
                            <option value="shortlisted">Shortlist</option>
                            <option value="selected">Select</option>
                            <option value="rejected">Reject</option>
                          </select>

                          {statusLower === "shortlisted" && (
                            <button
                              type="button"
                              onClick={() => {
                                setScheduleTarget(app);
                                setInterviewForm({
                                  round_name: "Technical Round 1",
                                  interview_date: "",
                                  interview_mode: "Online",
                                  meeting_link: "",
                                });
                              }}
                              className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                            >
                              <CalendarPlus className="w-3.5 h-3.5" />
                              Schedule
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Schedule Interview Modal */}
      <Modal
        open={Boolean(scheduleTarget)}
        onClose={() => setScheduleTarget(null)}
        title="Schedule Interview"
        subtitle={
          scheduleTarget
            ? `${scheduleTarget.full_name} (${scheduleTarget.roll_number}) • Application #${scheduleTarget.application_id}`
            : ""
        }
      >
        <form onSubmit={handleScheduleInterview} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Round Name</label>
            <input
              required
              value={interviewForm.round_name}
              onChange={(e) => setInterviewForm((p) => ({ ...p, round_name: e.target.value }))}
              placeholder="e.g. Technical Round 1"
              className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date & Time
              </label>
              <input
                type="datetime-local"
                required
                value={interviewForm.interview_date}
                onChange={(e) =>
                  setInterviewForm((p) => ({ ...p, interview_date: e.target.value }))
                }
                className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mode</label>
              <select
                value={interviewForm.interview_mode}
                onChange={(e) =>
                  setInterviewForm((p) => ({ ...p, interview_mode: e.target.value }))
                }
                className="w-full h-10 px-3.5 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:border-blue-500"
              >
                <option value="Online">Online</option>
                <option value="In-Person">In-Person</option>
                <option value="Phone">Phone</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Meeting Link <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              type="url"
              value={interviewForm.meeting_link}
              onChange={(e) => setInterviewForm((p) => ({ ...p, meeting_link: e.target.value }))}
              placeholder="https://meet.google.com/..."
              className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setScheduleTarget(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={scheduling}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50"
            >
              {scheduling ? "Scheduling..." : "Schedule Round"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
