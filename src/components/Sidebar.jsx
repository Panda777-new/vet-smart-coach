import React, { useState } from "react";
import "../styles/Sidebar.css";

export default function Sidebar() {
  const [open, setOpen] = useState(true);

  const toggleSidebar = () => setOpen(!open);

  return (
    <>
      <div className={`sidebar ${open ? "open" : "collapsed"}`}>
        <h2><span className="text">{open ? "VET SMART COACH" : "VET"}</span></h2>
        <ul>
          <li>
            <a href="/upload" target="_blank" rel="noopener noreferrer">
              📄 <span className="text">{open && "Upload Document"}</span>
            </a>
          </li>
          <li>
            <a href="/rto-dashboard" target="_blank" rel="noopener noreferrer">
              🧑‍💼 <span className="text">{open && "Assessment Review"}</span>
            </a>
          </li>
          <li>
            <a href="/AnalysisDashboard" target="_blank" rel="noopener noreferrer">
              🧑‍💼 <span className="text">{open && "Analysis DashBoard"}</span>
            </a>
          </li>
          <li>
            <a href="/Logs" target="_blank" rel="noopener noreferrer">
              🧑‍💼 <span className="text">{open && "Logs"}</span>
            </a>
          </li>
        </ul>
      </div>
      <button className={`sidebar-toggle ${open ? "" : "collapsed"}`} onClick={toggleSidebar}>
        {open ? "◀" : "▶"}
      </button>
    </>
  );
}
