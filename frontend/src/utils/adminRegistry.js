const JOBS_KEY = "placetrack_admin_jobs";
const INTERVIEWS_KEY = "placetrack_admin_interviews";

function readList(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeList(key, items) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function getTrackedJobs() {
  return readList(JOBS_KEY);
}

export function upsertTrackedJob(job) {
  const normalizedId = Number(job.job_id ?? job.id);
  const normalized = { ...job, job_id: normalizedId };
  const existing = readList(JOBS_KEY);
  const idx = existing.findIndex((item) => Number(item.job_id) === normalizedId);
  if (idx >= 0) {
    existing[idx] = { ...existing[idx], ...normalized };
  } else {
    existing.unshift(normalized);
  }
  writeList(JOBS_KEY, existing);
  return existing;
}

export function syncTrackedJobs(jobsFromApi = []) {
  const normalized = jobsFromApi.map((job) => ({
    ...job,
    job_id: Number(job.job_id ?? job.id),
  }));
  writeList(JOBS_KEY, normalized);
  return normalized;
}

export function removeTrackedJob(jobId) {
  const targetId = Number(jobId);
  const filtered = readList(JOBS_KEY).filter((item) => Number(item.job_id) !== targetId);
  writeList(JOBS_KEY, filtered);
  return filtered;
}

export function getTrackedInterviews() {
  return readList(INTERVIEWS_KEY);
}

export function upsertTrackedInterview(interview) {
  const existing = readList(INTERVIEWS_KEY);
  const idx = existing.findIndex(
    (item) => Number(item.interview_id) === Number(interview.interview_id)
  );
  if (idx >= 0) {
    existing[idx] = { ...existing[idx], ...interview };
  } else {
    existing.unshift(interview);
  }
  writeList(INTERVIEWS_KEY, existing);
  return existing;
}
