import { Award, BookOpen, GraduationCap, Hash, Mail, User } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { getInitials } from "../../utils/formatters";

export default function StudentProfile() {
  const { user, studentRecord } = useAuth();

  const fullName = studentRecord?.full_name || user?.username || "Student";

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">My Profile</h1>
        <p className="text-sm text-slate-500 mt-1">
          Your verified campus placement identity and academic credentials.
        </p>
      </div>

      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-xl font-extrabold flex items-center justify-center shrink-0">
          {getInitials(fullName)}
        </div>
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-slate-900 truncate">{fullName}</h2>
          <p className="text-sm text-slate-500 mt-0.5">{user?.email}</p>
          <div className="flex flex-wrap gap-2 mt-3">
            <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold capitalize">
              {user?.role || "student"}
            </span>
            {studentRecord?.roll_number && (
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold tabular-nums">
                Roll: {studentRecord.roll_number}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Account & Academic Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Account Information
          </h3>
          <div className="space-y-3.5 text-sm">
            <div className="flex items-center gap-3">
              <User className="w-4 h-4 text-slate-400 shrink-0" />
              <div>
                <p className="text-xs text-slate-400">Username</p>
                <p className="font-semibold text-slate-800">{user?.username || "—"}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-slate-400 shrink-0" />
              <div>
                <p className="text-xs text-slate-400">Email</p>
                <p className="font-semibold text-slate-800">{user?.email || "—"}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Hash className="w-4 h-4 text-slate-400 shrink-0" />
              <div>
                <p className="text-xs text-slate-400">User ID</p>
                <p className="font-semibold text-slate-800 tabular-nums">#{user?.user_id || "—"}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Academic Credentials
          </h3>
          {studentRecord ? (
            <div className="space-y-3.5 text-sm">
              <div className="flex items-center gap-3">
                <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
                <div>
                  <p className="text-xs text-slate-400">Branch & Batch</p>
                  <p className="font-semibold text-slate-800">
                    {studentRecord.branch} • Class of {studentRecord.graduation_year}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Award className="w-4 h-4 text-slate-400 shrink-0" />
                <div>
                  <p className="text-xs text-slate-400">CGPA</p>
                  <p className="font-semibold text-slate-800 tabular-nums">{studentRecord.cgpa}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <GraduationCap className="w-4 h-4 text-slate-400 shrink-0" />
                <div>
                  <p className="text-xs text-slate-400">Active Backlogs</p>
                  <p className="font-semibold text-slate-800 tabular-nums">
                    {studentRecord.backlogs}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              Academic record details could not be loaded.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
