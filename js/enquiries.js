const API_BASE_URL = ["localhost", "127.0.0.1"].includes(location.hostname)
  ? "http://localhost:5000" : "https://vft-backend.onrender.com";
const token = localStorage.getItem("adminToken");
const enquiryTable = document.getElementById("enquiryTable");
const totalEnquiriesEl = document.getElementById("totalEnquiries");
const newEnquiriesEl = document.getElementById("newEnquiries");
const confirmedEnquiriesEl = document.getElementById("confirmedEnquiries");
const pendingEnquiriesEl = document.getElementById("pendingEnquiries");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
let enquiries = [];

function headers() {
  return { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
}
async function request(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { ...headers(), ...(options.headers || {}) } });
  let data = {};
  try { data = await response.json(); } catch {}
  if (response.status === 401 || response.status === 403) {
    localStorage.removeItem("adminToken"); alert("Session expired. Please login again.");
    location.href = "index.html"; throw new Error("AUTH_EXPIRED");
  }
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}
function filtered() {
  const q = (searchInput?.value || "").trim().toLowerCase();
  const status = statusFilter?.value || "";
  return enquiries.filter(e =>
    [e.full_name, e.email, e.phone].some(v => String(v || "").toLowerCase().includes(q)) &&
    (!status || (e.status || "new") === status)
  );
}
function dateText(value) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString();
}
function render() {
  if (!enquiryTable) return;
  enquiryTable.innerHTML = "";
  const rows = filtered();
  if (!rows.length) {
    enquiryTable.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:1rem">No enquiries found</td></tr>`;
    return;
  }
  rows.forEach(e => {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${escapeHTML(e.full_name || "-")}</td>
      <td>${escapeHTML(e.email || "-")}</td><td>${escapeHTML(e.room_type || "-")}</td>
      <td>${dateText(e.check_in)}</td><td>${dateText(e.check_out)}</td>
      <td><select data-id="${e._id}" class="status-dropdown">
        ${["new","contacted","confirmed","completed","cancelled"].map(s => `<option value="${s}" ${s === (e.status || "new") ? "selected" : ""}>${s}</option>`).join("")}
      </select></td>
      <td><button type="button" data-view="${e._id}">View</button>
      <button type="button" data-delete="${e._id}">Delete</button></td>`;
    enquiryTable.appendChild(tr);
  });
  enquiryTable.querySelectorAll("select[data-id]").forEach(el => el.addEventListener("change", async () => {
    try { await request(`${API_BASE_URL}/api/enquiries/${el.dataset.id}`, { method:"PATCH", body:JSON.stringify({status:el.value}) }); await load(); }
    catch (e) { alert(e.message); }
  }));
  enquiryTable.querySelectorAll("button[data-view]").forEach(el => el.addEventListener("click", () => {
    const e = enquiries.find(x => x._id === el.dataset.view);
    if (e) alert(`Name: ${e.full_name || "-"}\nEmail: ${e.email || "-"}\nPhone: ${e.phone || "-"}\nRoom: ${e.room_type || "-"}\nCheck-in: ${e.check_in || "-"}\nCheck-out: ${e.check_out || "-"}\nSpecial requests: ${e.special_requests || "-"}`);
  }));
  enquiryTable.querySelectorAll("button[data-delete]").forEach(el => el.addEventListener("click", async () => {
    if (!confirm("Delete this enquiry?")) return;
    try { await request(`${API_BASE_URL}/api/enquiries/${el.dataset.delete}`, {method:"DELETE"}); await load(); }
    catch (e) { alert(e.message); }
  }));
}
function escapeHTML(v) { return String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
async function load() {
  try {
    const data = await request(`${API_BASE_URL}/api/enquiries`);
    enquiries = Array.isArray(data) ? data : [];
    if (totalEnquiriesEl) totalEnquiriesEl.textContent = enquiries.length;
    if (newEnquiriesEl) newEnquiriesEl.textContent = enquiries.filter(e=>(e.status||"new")==="new").length;
    if (confirmedEnquiriesEl) confirmedEnquiriesEl.textContent = enquiries.filter(e=>e.status==="confirmed").length;
    if (pendingEnquiriesEl) pendingEnquiriesEl.textContent = enquiries.filter(e=>e.status==="contacted").length;
    render();
  } catch (e) { if (e.message !== "AUTH_EXPIRED") console.error(e); }
}
searchInput?.addEventListener("input", render);
statusFilter?.addEventListener("change", render);
if (!token) { alert("Please login first."); location.href = "index.html"; }
else load();
