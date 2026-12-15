import { useCallback, useEffect, useRef, useState } from 'react';
import { api, money } from '../api';

const LABELS = { ORPHANED: 'Orphaned', IDLE: 'Idle', OVERSIZED: 'Oversized', NO_OWNER: 'No owner' };

export default function Inventory({ version, onEdit }) {
  const [filters, setFilters] = useState({ search: '', provider: '', environment: '', wasteOnly: false });
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const latest = useRef(0); // number of the newest request

  const load = useCallback(async () => {
    const id = ++latest.current;
    try {
      const res = await api.list({ ...filters, page });
      if (id !== latest.current) return; // a newer request started, ignore this old answer
      if (page > res.meta.pages) return setPage(res.meta.pages);
      setResult(res);
      setError('');
    } catch (e) {
      if (id === latest.current) setError(e.message);
    }
  }, [filters, page]);

  // Short delay so typing in search does not send a request per key.
  useEffect(() => {
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [load, version]);

  const setFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  const act = async (action) => {
    try {
      await action();
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const select = (key, label, options) => (
    <select aria-label={label} value={filters[key]} onChange={(e) => setFilter(key, e.target.value)}>
      <option value="">{label}</option>
      {options.map((o) => <option key={o}>{o}</option>)}
    </select>
  );

  return (
    <section>
      <div className="filters">
        <input aria-label="Search by name" placeholder="Search by name" value={filters.search}
          onChange={(e) => setFilter('search', e.target.value)} />
        {select('provider', 'All providers', ['AWS', 'Azure', 'GCP'])}
        {select('environment', 'All environments', ['production', 'staging', 'development'])}
        <label className="check">
          <input type="checkbox" checked={filters.wasteOnly} onChange={(e) => setFilter('wasteOnly', e.target.checked)} />
          Only wasteful
        </label>
      </div>

      {error && <p className="error">{error}</p>}
      {!result && !error && <p>Loading…</p>}
      {result && result.data.length === 0 && <p>No resources match. Change the filters or add one.</p>}

      {result && result.data.length > 0 && (
        <div className="scroll">
          <table>
            <thead>
              <tr><th>Resource</th><th>Owner</th><th className="num">Monthly cost</th><th>Findings</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {result.data.map((r) => (
                <tr key={r._id}>
                  <td>
                    <strong>{r.name}</strong>
                    <small>{r.provider} {r.resourceType}, {r.environment}, {r.status}</small>
                  </td>
                  <td>{r.owner || 'Unassigned'}</td>
                  <td className="num">{money(r.monthlyCost)}</td>
                  <td>
                    {r.wasteDismissed && <span className="tag">Kept on purpose</span>}
                    {r.findings.map((f) => (
                      <span key={f.code} className={`tag ${f.severity}`} title={f.message}>{LABELS[f.code]}</span>
                    ))}
                    {r.findings[0] && <small>{r.findings[0].message}</small>}
                  </td>
                  <td className="actions">
                    <button onClick={() => onEdit(r)}>Edit</button>
                    {(r.findings.length > 0 || r.wasteDismissed) && (
                      <button onClick={() => act(() => api.dismiss(r._id))}>
                        {r.wasteDismissed ? 'Review again' : 'Keep'}
                      </button>
                    )}
                    <button onClick={() => window.confirm(`Delete ${r.name}?`) && act(() => api.remove(r._id))}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {result && (
        <div className="pager">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {result.meta.pages}</span>
          <button disabled={page >= result.meta.pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </section>
  );
}