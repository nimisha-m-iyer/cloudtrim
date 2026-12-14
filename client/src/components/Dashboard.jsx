import { useEffect, useState } from 'react';
import { api, money } from '../api';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.summary().then((res) => setData(res.data)).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p>Loading…</p>;
  if (data.totalResources === 0) return <p>No resources yet. Add one to see where money is going.</p>;

  return (
    <>
      <section>
        <h2>
          You could save {money(data.potentialSavings)} of your {money(data.totalMonthlyCost)} monthly bill
        </h2>
        <div className="meter" role="img" aria-label={`${data.wastePercent}% of spend is avoidable`}>
          <div style={{ width: `${data.wastePercent}%` }} />
        </div>
        <p>
          {data.wastePercent}% is avoidable. {data.flaggedResources} of {data.totalResources} resources need attention.
        </p>
      </section>

      <section>
        <h3>Biggest savings</h3>
        <table>
          <tbody>
            {data.topSavings.map((r) => (
              <tr key={r._id}>
                <td>{r.name}</td>
                <td>{r.provider}, {r.environment}</td>
                <td>{r.finding.toLowerCase()}</td>
                <td className="num">{money(r.potentialSavings)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h3>Monthly cost by provider</h3>
        {Object.entries(data.costByProvider).map(([provider, cost]) => (
          <div className="bar-row" key={provider}>
            <span>{provider}</span>
            <div className="bar"><div style={{ width: `${(cost / (data.totalMonthlyCost || 1)) * 100}%` }} /></div>
            <span className="num">{money(cost)}</span>
          </div>
        ))}
      </section>
    </>
  );
}