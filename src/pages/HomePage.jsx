import React from "react";
import Sidebar from "../components/Sidebar";
import HomeContent from "../components/HomeContent";
import "../styles/HomePage.css";

export default function HomePage() {
  return (
    <div className="home-page">
      <Sidebar />
      <div className="home-content">
        <HomeContent />
      </div>
    </div>
  );
}
