import { useState } from 'react';
import Dashboard from './components/Dashboard';
import Inventory from './components/Inventory';
import ResourceForm from './components/ResourceForm';

export default function App() {
  const [tab, setTab] = useState('dashboard');
  const [editing, setEditing] = useState(null); // null = closed, {} = new
  const [version, setVersion] = useState(0); // bump to reload data

  const saved = () => {
    setEditing(null);
    setVersion((v) => v + 1);
  };

  return (
    <main>
      <header>
        <h1>CloudTrim</h1>
        <nav>
          {['dashboard', 'inventory'].map((t) => (
            <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
              {t === 'dashboard' ? 'Dashboard' : 'Inventory'}
            </button>
          ))}
          <button className="primary" onClick={() => { setTab('inventory'); setEditing({}); }}>
            Add resource
          </button>
        </nav>
      </header>

      {tab === 'dashboard' ? (
        <Dashboard />
      ) : (
        <>
          {editing && (
            <ResourceForm key={editing._id || 'new'} resource={editing} onSaved={saved} onCancel={() => setEditing(null)} />
          )}
          <Inventory version={version} onEdit={setEditing} />
        </>
      )}
    </main>
  );
}