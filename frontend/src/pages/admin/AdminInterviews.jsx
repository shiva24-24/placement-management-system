import { useState } from "react";
import { CalendarClock, CalendarPlus, CheckCircle2, ExternalLink } from "lucide-react";
import API from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { parseApiError } from "../../utils/errors";
import { formatDateTime } from "../../utils/formatters";
import { getTrackedInterviews, upsertTrackedInterview } from "../../utils/adminRegistry";
import { StatusBadge } from "../../components/StatusBadge";
import { EmptyState } from "../../components/EmptyState";
import { Modal } from "../../components/Modal";

const INITIAL_INTERVIEW_FORM = {
  application_id: "",
  round_name: "Technical Round 1",
  interview_date: "",
  interview_mode: "Online",
  meeting_link: "",
};

export default function AdminInterviews() {
  const toast = useToast();

  const [interviews, setInterviews] = useState(() => getTrackedInterviews());
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_INTERVIEW_FORM);
  const [scheduling, setScheduling] = useState(false);

  const [directInterviewId, setDirectInterviewId] = useState("");
  const [directStatus, setDirectStatus] = useState("cleared");
  const [updatingId, setUpdatingId] = useState(null);

  const handleSchedule = async (e) => {
    e.preventDefault();
    setScheduling(true);
    try {
      const payload = {
        application_id: Number(form.application_id),
        round_name: form.round_name.trim(),
        interview_date: new Date(form.interview_date).toISOString(),
        interview_mode: form.interview_mode,
        meeting_link: form.meeting_link.trim() || null,
      };
      const res = await API.post("/admin/interviews", payload);
      const updated = upsertTrackedInterview({
        interview_id: res.data.interview_id,
        ...payload,
        status: "scheduled",
      });
      setInterviews(updated);
      setForm(INITIAL_INTERVIEW_FORM);
      setModalOpen(false);
      toast.success(
        "Interview scheduled",
        `Interview #${res.data.interview_id} scheduled for Application #${payload.application_id}.`
      );
    } catch (err) {
      const parsed = parseApiError(err, "Failed to schedule interview.");
      toast.error("Scheduling failed", parsed.message, parsed.reasons);
    } finally {
      setScheduling(false);
    }
  };

  const handleUpdateResult = async (interviewId, status) => {
    const id = Number(interviewId);
    if (!id || id < 1) return;
    setUpdatingId(id);
    try {
      const res = await API.put(`/admin/interviews/${id}/result`, { status });
      const updated = upsertTrackedInterview({
        interview_id: res.data.interview_id,
        status: res.data.status,
      });
      setInterviews(updated);
      toast.success(
        "Interview result updated",
        `Interview #${res.data.interview_id} marked as ${res.data.status}.`
      );
    } catch (err) {
      const parsed = parseApiError(err, "Failed to update interview result.");
      toast.error("Update failed", parsed.message);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Interviews & Results
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Schedule rounds for shortlisted applications and record final round outcomes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition self-start sm:self-auto"
        >
          <CalendarPlus className="w-4 h-4" />
          Schedule Interview
        </button>
      </div>

      {/* Direct Result Update by Interview ID */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Update Result by Interview ID</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Update any interview round status directly using its Interview ID.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleUpdateResult(directInterviewId, directStatus);
            }}
            className="flex flex-wrap items-center gap-2.5"
          >
            <input
              type="number"
              min="1"
              required
              placeholder="Interview ID (e.g. 1)"
              value={directInterviewId}
              onChange={(e) => setDirectInterviewId(e.target.value)}
              className="h-10 w-44 px-3.5 rounded-xl border border-slate-200 text-sm tabular-nums outline-none focus:border-blue-500"
            />
            <select
              value={directStatus}
              onChange={(e) => setDirectStatus(e.target.value)}
              className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none focus:border-blue-500"
            >
              <option value="cleared">Cleared</option>
              <option value="not_cleared">Not Cleared</option>
              <option value="scheduled">Scheduled</option>
            </select>
            <button
              type="submit"
              disabled={!directInterviewId || updatingId === Number(directInterviewId)}
              className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-xs font-semibold disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Save Result
            </button>
          </form>
        </div>
      </div>

      {/* Tracked Interviews Table */}
      {interviews.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No interviews scheduled in this browser yet"
          description="Schedule an interview from here (using a shortlisted Application ID) or directly from the Applications page."
          action={
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
            >
              Schedule Interview
            </button>
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">ID</th>
                  <th className="py-3.5 px-5">Candidate / Application</th>
                  <th className="py-3.5 px-5">Round</th>
                  <th className="py-3.5 px-5">Date & Mode</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Update Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {interviews.map((item) => (
                  <tr key={item.interview_id} className="hover:bg-slate-50/70 transition">
                    <td className="py-4 px-5 font-mono text-xs text-slate-500">
                      #{item.interview_id}
                    </td>
                    <td className="py-4 px-5">
                      <p className="font-bold text-slate-900">
                        {item.student_name || `Application #${item.application_id || "—"}`}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.company_name
                          ? `${item.company_name} • ${item.job_role}`
                          : `App #${item.application_id || "—"}`}
                      </p>
                    </td>
                    <td className="py-4 px-5 font-medium text-slate-800">
                      {item.round_name || "—"}
                    </td>
                    <td className="py-4 px-5 text-xs text-slate-600">
                      <p>{formatDateTime(item.interview_date)}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span>{item.interview_mode || "—"}</span>
                        {item.meeting_link && (
                          <a
                            href={item.meeting_link}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold"
                          >
                            Link <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-5">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="py-4 px-5 text-right">
                      <select
                        aria-label={`Update result for interview ${item.interview_id}`}
                        disabled={updatingId === item.interview_id}
                        value={item.status || "scheduled"}
                        onChange={(e) => handleUpdateResult(item.interview_id, e.target.value)}
                        className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none focus:border-blue-500 disabled:opacity-50"
                      >
                        <option value="scheduled">Scheduled</option>
                        <option value="cleared">Cleared</option>
                        <option value="not_cleared">Not Cleared</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Schedule Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Schedule New Interview"
        subtitle="Only shortlisted applications can be scheduled for interview rounds."
      >
        <form onSubmit={handleSchedule} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Application ID
              </label>
              <input
                type="number"
                min="1"
                required
                placeholder="e.g. 1"
                value={form.application_id}
                onChange={(e) => setForm((p) => ({ ...p, application_id: e.target.value }))}
                className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm tabular-nums outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Round Name
              </label>
              <input
                required
                placeholder="e.g. HR Round"
                value={form.round_name}
                onChange={(e) => setForm((p) => ({ ...p, round_name: e.target.value }))}
                className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date & Time
              </label>
              <input
                type="datetime-local"
                required
                value={form.interview_date}
                onChange={(e) => setForm((p) => ({ ...p, interview_date: e.target.value }))}
                className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mode</label>
              <select
                value={form.interview_mode}
                onChange={(e) => setForm((p) => ({ ...p, interview_mode: e.target.value }))}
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
              placeholder="https://meet.google.com/..."
              value={form.meeting_link}
              onChange={(e) => setForm((p) => ({ ...p, meeting_link: e.target.value }))}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={scheduling}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50"
            >
              {scheduling ? "Scheduling..." : "Schedule Interview"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
