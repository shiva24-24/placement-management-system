import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, GraduationCap, UserPlus } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { parseApiError } from "../utils/errors";

const BRANCH_OPTIONS = [
  "CSE",
  "IT",
  "ECE",
  "EEE",
  "MECH",
  "CIVIL",
  "AI & DS",
  "AIML",
];

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const currentYear = new Date().getFullYear();

  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    full_name: "",
    roll_number: "",
    branch: "CSE",
    graduation_year: currentYear,
    cgpa: "",
    backlogs: 0,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reasons, setReasons] = useState([]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setReasons([]);

    if (form.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    const cgpaVal = Number(form.cgpa);
    if (Number.isNaN(cgpaVal) || cgpaVal < 0 || cgpaVal > 10) {
      setError("Please enter a valid CGPA between 0.0 and 10.0.");
      return;
    }

    setLoading(true);
    try {
      await register({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        full_name: form.full_name.trim(),
        roll_number: form.roll_number.trim(),
        branch: form.branch.trim(),
        graduation_year: Number(form.graduation_year),
        cgpa: cgpaVal,
        backlogs: Number(form.backlogs) || 0,
      });

      toast.success("Account created!", "You can now sign in with your email and password.");
      navigate("/login", { state: { email: form.email.trim() }, replace: true });
    } catch (err) {
      const parsed = parseApiError(err, "Registration failed. Please check your details.");
      setError(parsed.message);
      setReasons(parsed.reasons);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl w-full mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Sign In
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-extrabold flex items-center justify-center">
              P
            </div>
            <span className="font-bold text-slate-900">PlaceTrack</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 sm:px-8 py-6 bg-gradient-to-r from-slate-950 to-blue-950 text-white flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center shrink-0">
              <GraduationCap className="w-6 h-6 text-blue-300" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Student Registration</h1>
              <p className="text-sm text-slate-300 mt-0.5">
                Create your campus placement profile to browse and apply for drives.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
            {/* Account Credentials */}
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Account Credentials
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Username
                  </label>
                  <input
                    name="username"
                    type="text"
                    required
                    placeholder="e.g. aarav_2026"
                    value={form.username}
                    onChange={handleChange}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <input
                    name="email"
                    type="email"
                    required
                    placeholder="student@college.edu"
                    value={form.email}
                    onChange={handleChange}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Password <span className="text-xs font-normal text-slate-400">(min 8 characters)</span>
                  </label>
                  <div className="relative">
                    <input
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      placeholder="Create a strong password"
                      value={form.password}
                      onChange={handleChange}
                      className="w-full h-11 px-3.5 pr-11 rounded-xl border border-slate-300 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Academic Details */}
            <div className="pt-2 border-t border-slate-100">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Academic Profile
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Full Name
                  </label>
                  <input
                    name="full_name"
                    type="text"
                    required
                    placeholder="Aarav Sharma"
                    value={form.full_name}
                    onChange={handleChange}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Roll Number
                  </label>
                  <input
                    name="roll_number"
                    type="text"
                    required
                    placeholder="22CS101"
                    value={form.roll_number}
                    onChange={handleChange}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Branch / Department
                  </label>
                  <select
                    name="branch"
                    value={form.branch}
                    onChange={handleChange}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm bg-white outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  >
                    {BRANCH_OPTIONS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Graduation Year
                  </label>
                  <input
                    name="graduation_year"
                    type="number"
                    required
                    min={2020}
                    max={2035}
                    value={form.graduation_year}
                    onChange={handleChange}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm tabular-nums outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Current CGPA (0 - 10)
                  </label>
                  <input
                    name="cgpa"
                    type="number"
                    step="0.01"
                    min={0}
                    max={10}
                    required
                    placeholder="8.45"
                    value={form.cgpa}
                    onChange={handleChange}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm tabular-nums outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Active Backlogs
                  </label>
                  <input
                    name="backlogs"
                    type="number"
                    min={0}
                    max={20}
                    required
                    value={form.backlogs}
                    onChange={handleChange}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm tabular-nums outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-sm">
                <p className="font-semibold">{error}</p>
                {reasons.length > 0 && (
                  <ul className="mt-1 list-disc list-inside text-xs space-y-0.5">
                    {reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition shadow-sm shadow-blue-600/20 disabled:opacity-60 flex items-center justify-center gap-2 text-sm"
            >
              <UserPlus className="w-4.5 h-4.5" />
              {loading ? "Creating account..." : "Create Student Account"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
