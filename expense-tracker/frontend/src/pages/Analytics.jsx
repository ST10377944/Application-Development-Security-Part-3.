// pages/Analytics.jsx
import { useState, useEffect } from 'react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, Title, Tooltip, Legend, Filler,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import api from '../utils/api';
import { formatCurrency, todayISO, CAT_COLORS, CATEGORIES } from '../utils/format';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend, Filler);

// Shared options for bar + line charts (have x/y scales)
const AXIS_OPTS = {
  maintainAspectRatio: false,
  responsive: true,
  plugins: {
    legend: { labels: { color: '#9898b8', font: { family: 'DM Sans', size: 12 }, boxWidth: 12 } },
  },
  scales: {
    x: { ticks: { color: '#5a5a7a', maxTicksLimit: 10 }, grid: { color: 'rgba(46,46,69,0.6)' } },
    y: {
      ticks: { color: '#5a5a7a', callback: v => `R${v}` },
      grid: { color: 'rgba(46,46,69,0.6)' },
    },
  },
};

// Doughnut options — NO scales property (causes console warning)
const DONUT_OPTS = {
  maintainAspectRatio: false,
  responsive: true,
  cutout: '65%',
  plugins: {
    legend: { labels: { color: '#9898b8', font: { family: 'DM Sans', size: 12 }, boxWidth: 12 } },
  },
};

export default function Analytics() {
  const [daily,   setDaily]   = useState([]);
  const [summary, setSummary] = useState([]);
  const [loading, setLoading] = useState(false);
  const today = todayISO();
  const [filter, setFilter] = useState({ from: today.slice(0, 7) + '-01', to: today });

  const load = async () => {
    setLoading(true);
    try {
      const [d, s] = await Promise.all([
        api.get(`/expenses/daily?from=${filter.from}&to=${filter.to}`),
        api.get(`/expenses/summary?from=${filter.from}&to=${filter.to}`),
      ]);
      setDaily(d.data.daily);
      setSummary(s.data.summary);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [filter]);

  // Stacked bar: each category is a dataset, dates are x-axis labels
  const allDates = [...new Set(daily.map(d => d.date))].sort();
  const stackedData = {
    labels: allDates,
    datasets: CATEGORIES
      .map(cat => ({
        label: cat,
        data: allDates.map(date => daily.find(d => d.date === date && d.category === cat)?.total || 0),
        backgroundColor: CAT_COLORS[cat] + 'cc',
        borderColor: CAT_COLORS[cat],
        borderWidth: 1,
      }))
      .filter(ds => ds.data.some(v => v > 0)),
  };

  // Line chart: daily totals
  const lineData = {
    labels: allDates,
    datasets: [{
      label: 'Daily Total',
      data: allDates.map(date => daily.filter(d => d.date === date).reduce((s, d) => s + d.total, 0)),
      borderColor: '#7c6af7',
      backgroundColor: 'rgba(124,106,247,0.12)',
      fill: true,
      tension: 0.4,
      pointBackgroundColor: '#7c6af7',
      pointRadius: 4,
      pointHoverRadius: 6,
    }],
  };

  // Doughnut: category breakdown
  const doughnutData = {
    labels: summary.map(s => s.category),
    datasets: [{
      data: summary.map(s => s.total),
      backgroundColor: summary.map(s => CAT_COLORS[s.category] || '#6b7280'),
      borderColor: '#13131a',
      borderWidth: 3,
      hoverOffset: 8,
    }],
  };

  const grandTotal = summary.reduce((s, c) => s + c.total, 0);

  return (
    <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div>
        <h1 style={{ fontSize: '2rem' }}>Analytics</h1>
        <p style={{ marginTop: 4 }}>Understand your spending trends</p>
      </div>

      {/* Date filter */}
      <div className="card" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'flex-end' }}>
          <div className="form-group" style={{ flex: '1 1 140px' }}>
            <label className="form-label">From</label>
            <input className="form-input" type="date" value={filter.from}
              onChange={e => setFilter(f => ({ ...f, from: e.target.value }))} />
          </div>
          <div className="form-group" style={{ flex: '1 1 140px' }}>
            <label className="form-label">To</label>
            <input className="form-input" type="date" value={filter.to}
              onChange={e => setFilter(f => ({ ...f, to: e.target.value }))} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text3)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Total Spent</div>
            <div style={{ fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: '1.5rem' }}>
              {formatCurrency(grandTotal)}
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
      ) : (
        <>
          {/* Stacked bar — full width */}
          <div className="card">
            <h4 style={{ marginBottom: 16 }}>Daily Spending by Category</h4>
            {stackedData.datasets.length > 0 ? (
              <div className="chart-wrap" style={{ height: 260 }}>
                <Bar
                  data={stackedData}
                  options={{
                    ...AXIS_OPTS,
                    scales: {
                      ...AXIS_OPTS.scales,
                      x: { ...AXIS_OPTS.scales.x, stacked: true },
                      y: { ...AXIS_OPTS.scales.y, stacked: true },
                    },
                  }}
                />
              </div>
            ) : <EmptyChart />}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 20 }}>
            {/* Line chart */}
            <div className="card">
              <h4 style={{ marginBottom: 16 }}>Daily Spend Trend</h4>
              {lineData.labels.length > 0 ? (
                <div className="chart-wrap" style={{ height: 240 }}>
                  <Line data={lineData} options={AXIS_OPTS} />
                </div>
              ) : <EmptyChart />}
            </div>

            {/* Doughnut */}
            <div className="card">
              <h4 style={{ marginBottom: 16 }}>Spending by Category</h4>
              {doughnutData.labels.length > 0 ? (
                <>
                  <div className="chart-wrap" style={{ height: 200 }}>
                    <Doughnut data={doughnutData} options={DONUT_OPTS} />
                  </div>
                  <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {summary.map(s => (
                      <div key={s.category} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div className="cat-dot" style={{ background: CAT_COLORS[s.category] }} />
                          <span style={{ fontSize: '13px' }}>{s.category}</span>
                        </div>
                        <div style={{ display: 'flex', gap: 12, fontSize: '13px' }}>
                          <span style={{ color: 'var(--text2)' }}>{grandTotal > 0 ? ((s.total / grandTotal) * 100).toFixed(1) : 0}%</span>
                          <span style={{ fontWeight: 600 }}>{formatCurrency(s.total)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : <EmptyChart />}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function EmptyChart() {
  return (
    <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text3)', fontSize: '14px' }}>
      No data for selected period
    </div>
  );
}
