import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Search, Users } from "lucide-react";
import API from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { parseApiError } from "../../utils/errors";
import { EmptyState } from "../../components/EmptyState";

const BRANCH_OPTIONS = ["", "CSE", "IT", "ECE", "EEE", "MECH", "CIVIL", "AI & DS", "AIML"];

export default function AdminStudents() {
  const toast = useToast();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [branch, setBranch] = useState("");
  const [minCgpa, setMinCgpa] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;

  const [students, setStudents] = useState([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const params = { page, limit };
        if (debouncedSearch) params.search = debouncedSearch;
        if (branch) params.branch = branch;
        if (minCgpa !== "" && !Number.isNaN(Number(minCgpa))) {
          params.min_cgpa = Number(minCgpa);
        }

        const res = await API.get("/admin/students", { params });
        if (!active) return;
        setStudents(res.data?.students || []);
        setTotalStudents(res.data?.total_students ?? 0);
      } catch (err) {
        if (!active) return;
        const parsed = parseApiError(err, "Failed to fetch students.");
        toast.error("Error loading students", parsed.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [page, limit, debouncedSearch, branch, minCgpa, toast]);

  const totalPages = Math.max(1, Math.ceil(totalStudents / limit));

  const handleReset = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setBranch("");
    setMinCgpa("");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Students Directory
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Search and filter registered students by name, roll number, branch, and CGPA.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700 self-start sm:self-auto tabular-nums">
          <Users className="w-3.5 h-3.5 text-blue-600" />
          {totalStudents} Total Students
        </span>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by student name or roll number..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full h-10 pl-10 pr-4 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={branch}
            onChange={(e) => {
              setBranch(e.target.value);
              setPage(1);
            }}
            className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 outline-none focus:border-blue-500"
          >
            {BRANCH_OPTIONS.map((opt) => (
              <option key={opt || "all"} value={opt}>
                {opt ? `Branch: ${opt}` : "All Branches"}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <input
            type="number"
            step="0.1"
            min="0"
            max="10"
            placeholder="Min CGPA"
            value={minCgpa}
            onChange={(e) => {
              setMinCgpa(e.target.value);
              setPage(1);
            }}
            className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm tabular-nums outline-none focus:border-blue-500"
          />
        </div>

        <div className="md:col-span-2">
          <button
            type="button"
            onClick={handleReset}
            className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-sm text-slate-500">
          Loading student records...
        </div>
      ) : students.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No students found"
          description="No student records match the active search or eligibility filters."
          action={
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
            >
              Clear Filters
            </button>
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-6">Roll Number</th>
                  <th className="py-3.5 px-6">Full Name</th>
                  <th className="py-3.5 px-6">Branch</th>
                  <th className="py-3.5 px-6">Graduation Year</th>
                  <th className="py-3.5 px-6">CGPA</th>
                  <th className="py-3.5 px-6 text-right">Backlogs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {students.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-6 font-mono text-xs font-semibold text-slate-700">
                      {student.roll_number}
                    </td>
                    <td className="py-3.5 px-6 font-bold text-slate-900">{student.full_name}</td>
                    <td className="py-3.5 px-6">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                        {student.branch}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-slate-600 tabular-nums">
                      {student.graduation_year}
                    </td>
                    <td className="py-3.5 px-6 font-bold text-blue-700 tabular-nums">
                      {Number(student.cgpa).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                          Number(student.backlogs) === 0
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {student.backlogs}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-6 py-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
            <span className="tabular-nums">
              Page <strong className="text-slate-900">{page}</strong> of{" "}
              <strong className="text-slate-900">{totalPages}</strong> ({totalStudents} records)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
