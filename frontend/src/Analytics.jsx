import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ResponsiveContainer
} from "recharts";

export default function Analytics({ leaves = [] }) {
  const statusData = [
    {
      name: "Approved",
      value: leaves.filter(
        l => l.status === "Approved"
      ).length
    },
    {
      name: "Pending",
      value: leaves.filter(
        l => l.status === "Pending"
      ).length
    },
    {
      name: "Rejected",
      value: leaves.filter(
        l => l.status === "Rejected"
      ).length
    }
  ];

  const colors = ["#22c55e", "#f59e0b", "#ef4444"];

  const monthlyTotals = {};

  leaves
    .filter(l => l.status === "Approved")
    .forEach(leave => {
      const month = leave.start?.slice(0, 7);

      if (month) {
        monthlyTotals[month] =
          (monthlyTotals[month] || 0) +
          Number(leave.days);
      }
    });

  const monthlyData = Object.keys(monthlyTotals)
    .sort()
    .map(month => ({
      month,
      days: monthlyTotals[month]
    }));

  return (
    <div className="analytics-grid">
      <div className="analytics-card">
        <h3>Leave Status Analysis</h3>

        <ResponsiveContainer width="100%" height={280}>
          <PieChart>
            <Pie
              data={statusData}
              dataKey="value"
              nameKey="name"
              innerRadius={55}
              outerRadius={90}
              label
            >
              {statusData.map((entry, index) => (
                <Cell
                  key={entry.name}
                  fill={colors[index]}
                />
              ))}
            </Pie>

            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="analytics-card">
        <h3>Monthly Approved Leave</h3>

        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={monthlyData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Legend />
            <Bar
              dataKey="days"
              name="Approved Leave Days"
              fill="#2563eb"
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}