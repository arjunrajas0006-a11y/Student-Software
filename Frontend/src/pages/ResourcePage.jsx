import { useCallback, useEffect, useState } from 'react';
import { FileSpreadsheet, Plus } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api, getErrorMessage } from '../api/client.js';
import { useConfirm } from '../components/Confirm.jsx';
import DataTable from '../components/DataTable.jsx';
import FilterBar from '../components/FilterBar.jsx';
import Modal from '../components/Modal.jsx';
import ResourceForm from '../components/ResourceForm.jsx';
import { TableSkeleton } from '../components/Skeleton.jsx';
import Toast from '../components/Toast.jsx';
import { Alert, Empty, PageHeader, Pagination } from '../components/ui.jsx';
import { findPage } from '../config/navigation.js';
import { resources } from '../config/resources.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useFetch, withQuery } from '../utils/useFetch.js';

/** One page for every list described in config/resources.js. */
export default function ResourcePage() {
  const { resourceKey } = useParams();
  const { user } = useAuth();
  const resource = resources[resourceKey];
  if (!resource || (resource.adminOnly && !user.roles.includes('admin'))) return <Navigate to="/dashboard" replace />;
  return <ResourceList key={resourceKey} resource={resource} page={findPage('admin', `/manage/${resourceKey}`)} />;
}

function ResourceList({ resource, page: menu }) {
  const blank = Object.fromEntries([['search', ''], ...(resource.filters || []).map((field) => [field.name, ''])]);
  const [filters, setFilters] = useState(blank);
  const [page, setPage] = useState(1);
  const confirm = useConfirm();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [form, setForm] = useState(null); // null, or { record, defaults }
  const [toast, setToast] = useState(null);
  const { data: rows, meta, loading, error, reload } = useFetch(withQuery(resource.endpoint, { ...filters, page }));
  const { data: options, reload: reloadOptions } = useFetch('/manage/options');
  const closeToast = useCallback(() => setToast(null), []);
  const closeForm = useCallback(() => setForm(null), []);
  const title = resource.singular.replace(/^\w/, (letter) => letter.toUpperCase());
  const filtered = Object.values(filters).some(Boolean);

  // Quick search opens this page with the empty form already showing.
  useEffect(() => {
    if (!options || !state?.add) return;
    setForm({ record: null });
    navigate('.', { replace: true, state: null });
  }, [options, state, navigate]);

  const save = async (values) => {
    if (form.record) await api.put(`${resource.endpoint}/${form.record.id}`, values);
    else await api.post(resource.endpoint, values);
    setToast({ message: `${title} ${form.record ? 'updated' : 'added'}.` });
    setForm(null); reload(); reloadOptions();
  };
  const remove = async (row) => {
    if (!await confirm({ title: `Delete this ${resource.singular}?`, text: `“${row.name || row.question}” will be deleted. This cannot be undone.`, action: 'Delete', danger: true })) return;
    try {
      await api.delete(`${resource.endpoint}/${row.id}`);
      setToast({ message: `${title} deleted.` });
      if (rows.length === 1 && page > 1) setPage(page - 1); else reload();
      reloadOptions();
    } catch (failure) { setToast({ type: 'error', message: getErrorMessage(failure) }); }
  };

  return <div className="page-stack">
    <PageHeader icon={menu.icon} title={resource.title} description={resource.description}>
      {resource.uploadLink && <Link className="button secondary" to="/questions/upload"><FileSpreadsheet size={17} /> Upload from Excel</Link>}
      <button className="button primary" disabled={!options} onClick={() => setForm({ record: null, defaults: filters })}><Plus size={17} /> Add {resource.singular}</button>
    </PageHeader>
    <section className="card table-card">
      <FilterBar fields={resource.filters} options={options} values={filters} placeholder={`Search ${resource.title.toLowerCase()}`} onChange={(next) => { setFilters(next); setPage(1); }} />
      <Alert>{error}</Alert>
      {!rows ? loading && <TableSkeleton /> : rows.length ? <DataTable rows={rows} columns={resource.columns} onEdit={(record) => options && setForm({ record })} onDelete={remove} />
        : <Empty title={filtered ? 'Nothing matches' : 'Nothing added yet'}>{filtered ? 'Change the search or filters.' : `Use “Add ${resource.singular}” to add the first one.`}</Empty>}
      <Pagination meta={meta} onPage={setPage} loading={loading} />
    </section>
    {form && <Modal wide={resource.fields.length > 4} title={`${form.record ? 'Edit' : 'Add'} ${resource.singular}`} onClose={closeForm}><ResourceForm resource={resource} record={form.record} defaults={form.defaults} options={options} onSubmit={save} onCancel={closeForm} /></Modal>}
    <Toast toast={toast} onClose={closeToast} />
  </div>;
}
