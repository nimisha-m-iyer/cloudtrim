import { useState } from 'react';
import { api } from '../api';

const FIELDS = [
  ['name', 'Name'],
  ['provider', 'Provider', ['AWS', 'Azure', 'GCP']],
  ['resourceType', 'Type', ['compute', 'storage', 'database', 'network']],
  ['region', 'Region'],
  ['environment', 'Environment', ['development', 'staging', 'production']],
  ['status', 'Status', ['running', 'stopped', 'unattached']],
  ['owner', 'Owner (team)'],
  ['monthlyCost', 'Monthly cost ($)'],
  ['avgCpuUtilization', 'Average CPU % (optional)'],
];
const NUMERIC = ['monthlyCost', 'avgCpuUtilization'];

export default function ResourceForm({ resource, onSaved, onCancel }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(FIELDS.map(([key, , options]) => [key, resource[key] ?? (options ? options[0] : '')]))
  );
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const data = { ...values, avgCpuUtilization: values.avgCpuUtilization === '' ? null : values.avgCpuUtilization };
    try {
      await (resource._id ? api.update(resource._id, data) : api.create(data));
      onSaved();
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <h3>{resource._id ? `Edit ${resource.name}` : 'Add resource'}</h3>
      {error && <p className="error">{error.message}</p>}
      <div className="grid">
        {FIELDS.map(([key, label, options]) => {
          const props = { value: values[key], onChange: (e) => setValues({ ...values, [key]: e.target.value }) };
          return (
            <label key={key}>
              {label}
              {options ? (
                <select {...props}>{options.map((o) => <option key={o}>{o}</option>)}</select>
              ) : (
                <input {...props} {...(NUMERIC.includes(key) && { type: 'number', min: 0, step: 'any' })}
                  required={['name', 'region', 'monthlyCost'].includes(key)} />
              )}
              <span className="error">{error?.errors?.find((x) => x.field === key)?.message}</span>
            </label>
          );
        })}
      </div>
      <button className="primary" disabled={saving}>{saving ? 'Saving…' : 'Save resource'}</button>{' '}
      <button type="button" onClick={onCancel}>Cancel</button>
    </form>
  );
}