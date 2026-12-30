import { useSearchParams } from 'react-router';
import { PageHeader } from '../../components/PageHeader';
import { AccountsTab } from './AccountsTab';
import { CatalogControlTab } from './CatalogControlTab';

const tabs = [
  { id: 'catalog', label: 'Catalog & API Control' },
  { id: 'accounts', label: 'Accounts & Roles' },
] as const;

export function AdminPage() {
  const [params, setParams] = useSearchParams();
  const active = params.get('tab') === 'accounts' ? 'accounts' : 'catalog';

  return (
    <>
      <PageHeader title="Admin Console" description="Restricted to the store administrator." />
      <div role="tablist" aria-label="Admin sections" className="mb-8 flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={active === tab.id}
            aria-controls="admin-panel"
            onClick={() => setParams(tab.id === 'catalog' ? {} : { tab: tab.id }, { replace: true })}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap ${
              active === tab.id ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div id="admin-panel" role="tabpanel" aria-labelledby={`tab-${active}`}>
        {active === 'catalog' ? <CatalogControlTab /> : <AccountsTab />}
      </div>
    </>
  );
}
