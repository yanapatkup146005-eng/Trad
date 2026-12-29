
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import StatCard from "../components/StatCard";
import AppLayout from "../components/AppLayout";

const chartData = [
  { date: "01 Dec", profit: 0 },
  { date: "05 Dec", profit: 120 },
  { date: "10 Dec", profit: 80 },
  { date: "15 Dec", profit: 250 },
  { date: "20 Dec", profit: 190 },
  { date: "25 Dec", profit: 380 },
  { date: "30 Dec", profit: 520 },
];

function Dashboard() {
  return (
  <AppLayout>
    <div className="mb-8">

        <div className="mb-8">
          <h1 className="text-3xl font-bold">
            Trading Dashboard
          </h1>

          <p className="text-slate-400 mt-2">
            Welcome back! Here's your trading overview.
          </p>
        </div>

        {/* Statistics */}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">

          <StatCard
            title="Net Profit"
            value="$520.00"
            description="+12.5% This Month"
          />

          <StatCard
            title="Win Rate"
            value="68.5%"
            description="Based on closed trades"
          />

          <StatCard
            title="Total Trades"
            value="42"
            description="This Month"
          />

          <StatCard
            title="Profit Factor"
            value="1.85"
            description="Gross profit / gross loss"
          />

        </div>

        {/* Profit Chart */}

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 mt-8">

          <h2 className="text-lg font-semibold mb-6">
            Profit Performance
          </h2>

          <div className="h-72">

            <ResponsiveContainer width="100%" height="100%">

              <AreaChart data={chartData}>

                <defs>
                  <linearGradient
                    id="profitColor"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="#3B82F6"
                      stopOpacity={0.4}
                    />

                    <stop
                      offset="95%"
                      stopColor="#3B82F6"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#334155"
                />

                <XAxis
                  dataKey="date"
                  stroke="#94A3B8"
                />

                <YAxis stroke="#94A3B8" />

                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0F172A",
                    border: "1px solid #334155",
                  }}
                />

                <Area
                  type="monotone"
                  dataKey="profit"
                  stroke="#3B82F6"
                  fill="url(#profitColor)"
                  strokeWidth={2}
                />

              </AreaChart>

            </ResponsiveContainer>

          </div>
        </div>

        {/* Recent Activity */}

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 mt-8">

          <h2 className="text-lg font-semibold mb-4">
            Recent Trades
          </h2>

          <p className="text-slate-400 text-sm">
            Your recent trading activities will appear here.
          </p>

        </div>

        <p className="text-xs text-slate-500 mt-6">
          Demo data only — not connected to live trading data.
        </p>

      </div>

    </AppLayout>
  );
}

export default Dashboard;
