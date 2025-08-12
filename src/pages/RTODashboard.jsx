import { useEffect, useState } from "react";
import axios from "axios";

export default function RTODashboard() {
  const [selectedSection, setSelectedSection] = useState("");
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [expandedIndex, setExpandedIndex] = useState(null);
  const [view, setView] = useState("pending");

  const sections = [
    { key: "assessment-tools", label: "Assessment Tools" },
    { key: "student-assessments", label: "Student Assessments (Optional)" },
    { key: "regulatory-docs", label: "Regulatory Docs (System Input)" },
    { key: "rto-policies", label: "RTO Policies (Future)" }
  ];

  const fetchFiles = async (section, currentView) => {
    setLoading(true);
    try {
      const response = await axios.get(`http://localhost:8000/files?section=${section}&view=${currentView}`);
      setFiles(response.data.files || []);
    } catch (err) {
      console.error("Failed to fetch files:", err);
      setFiles([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (filename, action) => {
    try {
      const formData = new FormData();
      formData.append("section", selectedSection);
      formData.append("filename", filename);

      await axios.post(`http://localhost:8000/${action}`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      fetchFiles(selectedSection, view);
    } catch (err) {
      console.error(`${action} failed:`, err);
    }
  };

  const downloadSummary = async (filename) => {
    try {
      const response = await axios.get(`http://localhost:8000/download-summary-pdf?section=${selectedSection}&filename=${filename}`, {
        responseType: "blob"
      });

      const url = window.URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${filename}_summary.pdf`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Download failed:", err);
      alert("Summary download failed. Make sure the backend PDF endpoint is working.");
    }
  };

  useEffect(() => {
    if (selectedSection) {
      fetchFiles(selectedSection, view);
    }
  }, [selectedSection, view]);

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif", maxWidth: "1200px", margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <h2 style={{ margin: 0 }}>Assessment Review</h2>
      </div>

      <div style={{ marginBottom: "1.5rem" }}>
        <label htmlFor="section-select" style={{ marginRight: "0.5rem", fontWeight: 500 }}>Select Section:</label>
        <select
          id="section-select"
          value={selectedSection}
          onChange={(e) => setSelectedSection(e.target.value)}
          style={{ padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc", minWidth: "250px" }}
        >
          <option value="">-- Choose Section --</option>
          {sections.map(({ key, label }) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      <div style={{ display: "flex", gap: "1rem", marginBottom: "1rem" }}>
        {["pending", "accepted", "rejected"].map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            style={{ padding: "0.5rem 1rem", backgroundColor: view === v ? "#007bff" : "#6c757d", color: "white", border: "none", borderRadius: "5px", cursor: "pointer" }}
          >
            {v.charAt(0).toUpperCase() + v.slice(1)}
          </button>
        ))}
      </div>

      {selectedSection && (
        <button onClick={() => setSelectedSection("")} style={{ marginBottom: "1rem", padding: "0.5rem 1rem", borderRadius: "5px", backgroundColor: "#ffc107", border: "none", cursor: "pointer" }}>
          Go Back
        </button>
      )}

      {loading ? (
        <div style={{ textAlign: "center" }}>Loading files...</div>
      ) : files.length === 0 ? (
        <div style={{ textAlign: "center", color: "#777" }}>No files found for this section and view.</div>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse", border: "1px solid #ddd" }}>
          <thead style={{ backgroundColor: "#f8f9fa" }}>
            <tr>
              <th style={cellStyle}>Filename</th>
              <th style={cellStyle}>Summary</th>
              <th style={cellStyle}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {files.map((file, idx) => (
              <tr key={idx} style={{ borderBottom: "1px solid #eee" }}>
                <td style={cellStyle}>{file.filename}</td>
                <td style={cellStyle}>
                  <button
                    onClick={() => setExpandedIndex(expandedIndex === idx ? null : idx)}
                    style={toggleButtonStyle}
                  >
                    {expandedIndex === idx ? "Hide Summary" : "View Summary"}
                  </button>
                  {expandedIndex === idx && (
                    <div style={{ marginTop: "0.75rem", background: "#f1f1f1", padding: "1rem", borderRadius: "6px" }}>
                      <pre style={{ whiteSpace: "pre-wrap", margin: 0 }}>{file.summary}</pre>
                    </div>
                  )}
                </td>
                <td style={cellStyle}>
                  {view === "pending" && (
                    <>
                      <button onClick={() => handleAction(file.filename, "accept")} style={{ ...toggleButtonStyle, backgroundColor: "#28a745", marginRight: "0.5rem" }}>Accept</button>
                      <button onClick={() => handleAction(file.filename, "reject")} style={{ ...toggleButtonStyle, backgroundColor: "#dc3545" }}>Reject</button>
                    </>
                  )}
                  {view === "rejected" && (
                    <button onClick={() => handleAction(file.filename, "accept-back")} style={{ ...toggleButtonStyle, backgroundColor: "#17a2b8" }}>Accept it back</button>
                  )}
                  <button onClick={() => downloadSummary(file.filename)} style={{ ...toggleButtonStyle, backgroundColor: "#ffc107", marginTop: "0.5rem" }}>Download Summary</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

const cellStyle = {
  padding: "1rem",
  border: "1px solid #ddd",
  textAlign: "left",
  verticalAlign: "top"
};

const toggleButtonStyle = {
  padding: "0.5rem 1rem",
  backgroundColor: "#007bff",
  color: "white",
  border: "none",
  borderRadius: "4px",
  cursor: "pointer"
};
