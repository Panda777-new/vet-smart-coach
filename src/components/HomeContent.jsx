import React, { useEffect } from "react";
import "../styles/HomeContent.css";

export default function HomeContent() {
  useEffect(() => {
    const sections = document.querySelectorAll(".section");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("show");
        }
      });
    }, { threshold: 0.1 });

    sections.forEach(sec => observer.observe(sec));
  }, []);

  return (
    <div className="content">
      <section className="section">
        <h1>Welcome to VET SMART COACH</h1>
        <p>A smart, AI-powered platform to manage student documents, streamline RTO reviews, and ensure compliance.</p>
      </section>

      <section className="section">
        <h2>How It Works</h2>
        <ul>
          <li>Students upload documents via the upload interface.</li>
          <li>RTOs access and review the files from the dashboard.</li>
          <li>AI-generated summaries assist in faster decision-making.</li>
          <li>Submission statuses can be tracked easily.</li>
        </ul>
      </section>

      <section className="section">
        <h2>Why VET SMART COACH?</h2>
        <p>We ensure security, transparency, and speed in processing your education compliance documents.</p>
      </section>
    </div>
  );
}
