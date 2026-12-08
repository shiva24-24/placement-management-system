import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  IndianRupee,
  Pencil,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import API from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { parseApiError } from "../../utils/errors";
import { formatDate, formatPackageLpa } from "../../utils/formatters";
import {
  getTrackedJobs,
  removeTrackedJob,
  syncTrackedJobs,
  upsertTrackedJob,
} from "../../utils/adminRegistry";
import { StatusBadge } from "../../components/StatusBadge";
import { EmptyState } from "../../components/EmptyState";
import { Modal } from "../../components/Modal";

const INITIAL_JOB_FORM = {
  company_name: "",
  job_role: "",
  description: "",
  package_lpa: "",
  min_cgpa: "6.5",
  max_backlogs: "0",
  graduation_year: String(new Date().getFullYear()),
  deadline: "",
};

export default function AdminJobs() {
  const toast = useToast();
  const navigate = useNavigate();

  const [jobs, setJobs] = useState(() => getTrackedJobs());
  const [loading, setLoading] = useState(true);

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);
  const [form, setForm] = useState(INITIAL_JOB_FORM);
  const [saving, setSaving] = useState(false);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [publishingId, setPublishingId] = useState(null);
  const [lookupJobId, setLookupJobId] = useState("");
  const [lookupPublishing, setLookupPublishing] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadJobs() {
      try {
        const res = await API.get("/admin/jobs");
        if (!active) return;
        const synced = syncTrackedJobs(res.data?.jobs || []);
        setJobs(synced);
      } catch (err) {
        if (!active) return;
        const parsed = parseApiError(err, "Unable to fetch job drives.");
        toast.error("Failed to load jobs", parsed.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadJobs();
    return () => {
      active = false;
    };
  }, [toast]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const openCreateModal = () => {
    setEditingJobId(null);
    setForm(INITIAL_JOB_FORM);
    setModalOpen(true);
  };

  const openEditModal = (job) => {
    const id = Number(job.job_id ?? job.id);
    setEditingJobId(id);
    setForm({
      company_name: job.company_name || "",
      job_role: job.job_role || "",
      description: job.description || "",
      package_lpa: job.package_lpa !== undefined ? String(job.package_lpa) : "",
      min_cgpa: job.min_cgpa !== undefined ? String(job.min_cgpa) : "0",
      max_backlogs: job.max_backlogs !== undefined ? String(job.max_backlogs) : "0",
      graduation_year:
        job.graduation_year !== undefined
          ? String(job.graduation_year)
          : String(new Date().getFullYear()),
      deadline: job.deadline ? String(job.deadline).slice(0, 10) : "",
    });
    setModalOpen(true);
  };

  const handleSaveJob = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        company_name: form.company_name.trim(),
        job_role: form.job_role.trim(),
        description: form.description.trim(),
        package_lpa: Number(form.package_lpa),
        min_cgpa: Number(form.min_cgpa),
        max_backlogs: Number(form.max_backlogs),
        graduation_year: Number(form.graduation_year),
        deadline: form.deadline,
      };

      if (editingJobId) {
        const res = await API.put(`/admin/jobs/${editingJobId}`, payload);
        const saved = res.data?.job || { ...payload, job_id: editingJobId };
        const updated = upsertTrackedJob({ ...saved, job_id: editingJobId });
        setJobs(updated);
        toast.success(
          "Job updated",
          `Job #${editingJobId} (${payload.company_name}) changes saved.`
        );
      } else {
        const res = await API.post("/admin/jobs", payload);
        const saved = res.data?.job || {
          ...payload,
          job_id: res.data.job_id,
          is_published: res.data.is_published,
        };
        const updated = upsertTrackedJob({ ...saved, job_id: res.data.job_id });
        setJobs(updated);
        toast.success(
          "Job notification created",
          `Job #${res.data.job_id} (${res.data.company_name}) saved as draft.`
        );
      }

      setForm(INITIAL_JOB_FORM);
      setEditingJobId(null);
      setModalOpen(false);
    } catch (err) {
      const parsed = parseApiError(
        err,
        editingJobId ? "Failed to update job." : "Failed to create job."
      );
      toast.error(
        editingJobId ? "Could not update job" : "Could not create job",
        parsed.message,
        parsed.reasons
      );
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async (jobId) => {
    setPublishingId(jobId);
    try {
      const res = await API.put(`/admin/jobs/${jobId}/publish`);
      const updated = upsertTrackedJob({
        job_id: res.data.job_id,
        company_name: res.data.company_name,
        job_role: res.data.job_role,
        is_published: res.data.is_published,
      });
      setJobs(updated);
      toast.success(
        "Job published!",
        `${res.data.company_name} (${res.data.job_role}) is now visible to students.`
      );
    } catch (err) {
      const parsed = parseApiError(err, "Failed to publish job.");
      toast.error("Publish failed", parsed.message);
    } finally {
      setPublishingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const id = Number(deleteTarget.job_id ?? deleteTarget.id);
    setDeleting(true);
    try {
      await API.delete(`/admin/jobs/${id}`);
      const updated = removeTrackedJob(id);
      setJobs(updated);
      toast.success(
        "Job deleted",
        `Job #${id} (${deleteTarget.company_name}) has been removed.`
      );
      setDeleteTarget(null);
    } catch (err) {
      const parsed = parseApiError(err, "Failed to delete job.");
      toast.error("Delete failed", parsed.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleDirectPublish = async (e) => {
    e.preventDefault();
    const id = Number(lookupJobId);
    if (!id || id < 1) return;
    setLookupPublishing(true);
    await handlePublish(id);
    setLookupPublishing(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Jobs & Publishing
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Create, edit, publish, or remove placement drives and inspect applicant lists.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Create Job Drive
        </button>
      </div>

      {/* Quick Action by Job ID */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Quick Action by Job ID</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Publish or review applications directly for any Job ID.
            </p>
          </div>
          <form onSubmit={handleDirectPublish} className="flex flex-wrap items-center gap-2.5">
            <input
              type="number"
              min="1"
              placeholder="Enter Job ID (e.g. 1)"
              value={lookupJobId}
              onChange={(e) => setLookupJobId(e.target.value)}
              className="h-10 w-44 px-3.5 rounded-xl border border-slate-200 text-sm tabular-nums outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={!lookupJobId || lookupPublishing}
              className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              {lookupPublishing ? "Publishing..." : "Publish Job"}
            </button>
            <button
              type="button"
              disabled={!lookupJobId}
              onClick={() => navigate(`/admin/jobs/${Number(lookupJobId)}/applications`)}
              className="h-10 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              View Applications
            </button>
          </form>
        </div>
      </div>

      {/* Jobs List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="bg-white rounded-2xl border border-slate-200 p-6 h-52 animate-pulse"
            >
              <div className="h-5 w-1/3 bg-slate-200 rounded mb-3" />
              <div className="h-4 w-1/2 bg-slate-100 rounded mb-6" />
              <div className="h-14 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No job drives created yet"
          description="Click 'Create Job Drive' to post your first campus recruitment opportunity."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
            >
              Create First Job Drive
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {jobs.map((job) => {
            const jobId = Number(job.job_id ?? job.id);
            return (
              <div
                key={jobId}
                className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 shrink-0">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                          JOB #{jobId}
                        </span>
                        <h3 className="text-base font-bold text-slate-900 truncate">
                          {job.job_role}
                        </h3>
                        <p className="text-sm font-medium text-slate-600 truncate">
                          {job.company_name}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={job.is_published ? "published" : "draft"} />
                  </div>

                  {job.description && (
                    <p className="text-sm text-slate-600 mt-3 line-clamp-2">{job.description}</p>
                  )}

                  <div className="flex flex-wrap gap-2 mt-4">
                    {job.package_lpa !== undefined && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold tabular-nums">
                        <IndianRupee className="w-3 h-3" />
                        {formatPackageLpa(job.package_lpa)}
                      </span>
                    )}
                    {job.min_cgpa !== undefined && (
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium tabular-nums">
                        Min CGPA: {job.min_cgpa}
                      </span>
                    )}
                    {job.max_backlogs !== undefined && (
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium tabular-nums">
                        Max Backlogs: {job.max_backlogs}
                      </span>
                    )}
                    {job.graduation_year !== undefined && (
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium tabular-nums">
                        Batch: {job.graduation_year}
                      </span>
                    )}
                    {job.deadline && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
                        <Calendar className="w-3 h-3 text-slate-500" />
                        {formatDate(job.deadline)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/jobs/${jobId}/applications`)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Applications
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(job)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                      aria-label={`Edit job ${jobId}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(job)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition"
                      aria-label={`Delete job ${jobId}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>

                  {job.is_published ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      Published
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={publishingId === jobId}
                      onClick={() => handlePublish(jobId)}
                      className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-xs font-semibold transition disabled:opacity-50"
                    >
                      {publishingId === jobId ? "Publishing..." : "Publish Job"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Job Modal */}
      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingJobId(null);
        }}
        title={editingJobId ? `Edit Job #${editingJobId}` : "Create Job Notification"}
        subtitle={
          editingJobId
            ? "Update company details, eligibility criteria, or deadline."
            : "New jobs are created as drafts. Publish them when ready for students to apply."
        }
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveJob} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Company Name
              </label>
              <input
                name="company_name"
                required
                placeholder="e.g. Acme Systems"
                value={form.company_name}
                onChange={handleChange}
                className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Job Role</label>
              <input
                name="job_role"
                required
                placeholder="e.g. Software Engineer"
                value={form.job_role}
                onChange={handleChange}
                className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Package (LPA)
              </label>
              <input
                name="package_lpa"
                type="number"
                step="0.1"
                min="0.1"
                required
                placeholder="e.g. 12.5"
                value={form.package_lpa}
                onChange={handleChange}
                className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm tabular-nums outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Application Deadline
              </label>
              <input
                name="deadline"
                type="date"
                required
                value={form.deadline}
                onChange={handleChange}
                className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Minimum CGPA (0–10)
              </label>
              <input
                name="min_cgpa"
                type="number"
                step="0.1"
                min="0"
                max="10"
                required
                value={form.min_cgpa}
                onChange={handleChange}
                className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm tabular-nums outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Max Backlogs Allowed
              </label>
              <input
                name="max_backlogs"
                type="number"
                min="0"
                required
                value={form.max_backlogs}
                onChange={handleChange}
                className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm tabular-nums outline-none focus:border-blue-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Eligible Graduation Year
              </label>
              <input
                name="graduation_year"
                type="number"
                min="2020"
                max="2035"
                required
                value={form.graduation_year}
                onChange={handleChange}
                className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm tabular-nums outline-none focus:border-blue-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Job Description & Requirements
              </label>
              <textarea
                name="description"
                rows={4}
                required
                placeholder="Describe responsibilities, tech stack, and selection process..."
                value={form.description}
                onChange={handleChange}
                className="w-full p-3.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-blue-500 resize-y"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setModalOpen(false);
                setEditingJobId(null);
              }}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : editingJobId
                ? "Save Changes"
                : "Create Draft Job"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete Job Drive?"
        subtitle={
          deleteTarget
            ? `Job #${deleteTarget.job_id ?? deleteTarget.id} • ${deleteTarget.company_name}`
            : ""
        }
        maxWidth="max-w-md"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-800">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
              <div className="text-xs leading-relaxed">
                <p className="font-bold text-sm text-rose-900">This action cannot be undone.</p>
                <p className="mt-1">
                  Deleting <strong>{deleteTarget.job_role}</strong> at{" "}
                  <strong>{deleteTarget.company_name}</strong> will also permanently remove any
                  student applications and scheduled interviews associated with this drive.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete Job"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
