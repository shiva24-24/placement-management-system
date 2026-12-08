import { useEffect, useState } from "react";
import { CalendarClock, CheckCircle2, ExternalLink, MapPin, Video } from "lucide-react";
import API from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { parseApiError } from "../../utils/errors";
import { formatDateTime } from "../../utils/formatters";
import { StatusBadge } from "../../components/StatusBadge";
import { EmptyState } from "../../components/EmptyState";

export default function StudentInterviews() {
  const toast = useToast();
  const [interviews, setInterviews] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("schedule");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const [intRes, resRes] = await Promise.allSettled([
        API.get("/student/my-interviews"),
        API.get("/student/my-interview-results"),
      ]);

      if (!active) return;

      if (intRes.status === "fulfilled") {
        setInterviews(intRes.value.data?.interviews || []);
      } else {
        const parsed = parseApiError(intRes.reason, "Failed to load interviews.");
        toast.error("Could not load interviews", parsed.message);
      }

      if (resRes.status === "fulfilled") {
        setResults(resRes.value.data?.results || []);
      }

      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [toast]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Interviews & Results
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            View upcoming interview rounds, meeting links, and round outcomes.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setTab("schedule")}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
              tab === "schedule" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
            }`}
          >
            Scheduled Rounds ({interviews.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("results")}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
              tab === "results" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
            }`}
          >
            Round Results ({results.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-sm text-slate-500">
          Loading interview schedule...
        </div>
      ) : tab === "schedule" ? (
        interviews.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title="No interviews scheduled yet"
            description="When an administrator schedules an interview for your shortlisted application, it will show up here."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {interviews.map((item) => {
              const isOnline = String(item.interview_mode || "").toLowerCase().includes("online");
              return (
                <div
                  key={item.interview_id}
                  className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                          {item.round_name}
                        </p>
                        <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                          {item.company_name}
                        </h3>
                        <p className="text-sm text-slate-500">{item.job_role}</p>
                      </div>
                      <StatusBadge status={item.status} />
                    </div>

                    <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <CalendarClock className="w-4 h-4 text-slate-400" />
                        <span className="font-medium">{formatDateTime(item.interview_date)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {isOnline ? (
                          <Video className="w-4 h-4 text-slate-400" />
                        ) : (
                          <MapPin className="w-4 h-4 text-slate-400" />
                        )}
                        <span>Mode: {item.interview_mode}</span>
                      </div>
                    </div>
                  </div>

                  {item.meeting_link && (
                    <a
                      href={item.meeting_link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition"
                    >
                      Join Meeting Link
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : results.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No interview results yet"
          description="Results for your completed interview rounds will appear here."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-6">Company</th>
                  <th className="py-3.5 px-6">Role</th>
                  <th className="py-3.5 px-6">Round</th>
                  <th className="py-3.5 px-6">Interview Date</th>
                  <th className="py-3.5 px-6 text-right">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {results.map((res, idx) => (
                  <tr key={`${res.company_name}-${res.round_name}-${idx}`} className="hover:bg-slate-50/70">
                    <td className="py-4 px-6 font-bold text-slate-900">{res.company_name}</td>
                    <td className="py-4 px-6 text-slate-700">{res.job_role}</td>
                    <td className="py-4 px-6 font-medium text-slate-700">{res.round_name}</td>
                    <td className="py-4 px-6 text-xs text-slate-500">
                      {formatDateTime(res.interview_date)}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <StatusBadge status={res.status} />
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
