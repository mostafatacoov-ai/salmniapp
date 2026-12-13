// Browser helper for calling the app's own API.
export async function api(path, { method = "GET", body, formData } = {}) {
  const init = { method, headers: {}, credentials: "same-origin" };
  if (formData) {
    init.body = formData;
  } else if (body !== undefined) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`/api${path}`, init);
  } catch {
    const err = new Error("Network error");
    err.code = "NETWORK";
    throw err;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.code = data.code || (res.status === 401 ? "UNAUTHORIZED" : "SERVER");
    err.status = res.status;
    throw err;
  }
  return data;
}
