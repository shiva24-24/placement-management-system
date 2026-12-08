/**
 * Extracts a human-readable error message (and optional reasons array)
 * from FastAPI / Pydantic Axios error responses.
 */
export function parseApiError(error, fallback = "Something went wrong. Please try again.") {
  const detail = error?.response?.data?.detail;

  if (!detail) {
    if (error?.message === "Network Error") {
      return {
        message: "Unable to reach the backend server. Ensure FastAPI is running on port 8000.",
        reasons: [],
      };
    }
    return { message: fallback, reasons: [] };
  }

  if (typeof detail === "string") {
    return { message: detail, reasons: [] };
  }

  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => {
        const field = Array.isArray(item?.loc) ? item.loc[item.loc.length - 1] : null;
        return field ? `${field}: ${item.msg}` : item?.msg;
      })
      .filter(Boolean);
    return {
      message: messages[0] || fallback,
      reasons: messages.slice(1),
    };
  }

  if (typeof detail === "object") {
    return {
      message: detail.message || fallback,
      reasons: Array.isArray(detail.reasons) ? detail.reasons : [],
    };
  }

  return { message: fallback, reasons: [] };
}
