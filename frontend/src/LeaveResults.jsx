import React from "react";
import "./LeaveResults.css";

export default function LeaveResults({ leaves = [] }) {
  const totalLeave = 15;

  const approved = leaves.filter(
    (leave) => leave.status === "Approved"
  );

  const annualUsed = approved
    .filter((leave) => leave.type === "Annual Leave")
    .reduce((sum, leave) => sum + Number(leave.days), 0);

  const sickUsed = approved
    .filter((leave) => leave.type === "Sick Leave")
    .reduce((sum, leave) => sum + Number(leave.days), 0);

  const remaining = totalLeave - annualUsed;

  const availablePercent = Math.max(
    0,
    (remaining / totalLeave) * 100
  );

  const usedPercent = 100 - availablePercent;
  const maxUsage = Math.max(annualUsed, sickUsed, 1);

  return (
    <section className="leave-results">
      <h2>Leave Balance Analysis</h2>

      <div className="result-summary">
        <div>
          <p>Allocated Leave</p>
          <h3>{totalLeave} Days</h3>
        </div>

        <div>
          <p>Used Annual Leave</p>
          <h3>{annualUsed} Days</h3>
        </div>

        <div>
          <p>Available Leave</p>
          <h3>{remaining} Days</h3>
        </div>
      </div>

      <div className="result-charts">
        <div className="result-chart">
          <h3>Annual Leave Distribution</h3>

          <div
            className="leave-donut"
            style={{
              background: `conic-gradient(
                #2563eb 0% ${availablePercent}%,
                #f59e0b ${availablePercent}% 100%
              )`,
            }}
          >
            <div className="donut-center">
              <strong>{availablePercent.toFixed(0)}%</strong>
              <span>Available</span>
            </div>
          </div>

          <p>🔵 Available: {availablePercent.toFixed(0)}%</p>
          <p>🟠 Used: {usedPercent.toFixed(0)}%</p>
        </div>

        <div className="result-chart">
          <h3>Leave Usage by Type</h3>

          <p>Annual Leave — {annualUsed} Days</p>
          <div className="usage-track">
            <div
              className="usage-annual"
              style={{
                width: `${annualUsed / maxUsage * 100}%`,
              }}
            />
          </div>

          <p>Sick Leave — {sickUsed} Days</p>
          <div className="usage-track">
            <div
              className="usage-sick"
              style={{
                width: `${sickUsed / maxUsage * 100}%`,
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}