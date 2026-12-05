'use client';

import { useState, useEffect } from 'react';
import { X, Plus, Trash2, GraduationCap, CheckCircle2, AlertCircle, RefreshCw, Pencil } from 'lucide-react';

export interface ProgramItem {
  id: string;
  code: string;
  name: string;
  department: string;
  studentCount: number;
}

interface ProgramsManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProgramsChanged?: () => void;
}

export function ProgramsManagementModal({
  isOpen,
  onClose,
  onProgramsChanged,
}: ProgramsManagementModalProps) {
  const [programs, setPrograms] = useState<ProgramItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<ProgramItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ code: '', name: '', department: '' });
  const [savingEdit, setSavingEdit] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' | null }>({
    text: '',
    type: null,
  });

  const fetchPrograms = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/programs');
      if (res.ok) {
        const data = await res.json();
        setPrograms(data.programs || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setMessage({ text: '', type: null });
      setConfirmDeleteItem(null);
      setEditingId(null);
      fetchPrograms();
    }
  }, [isOpen]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;

    setSubmitting(true);
    setMessage({ text: '', type: null });
    try {
      const res = await fetch('/api/programs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: code.trim(),
          name: name.trim(),
          department: department.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({ text: data.message || 'Program added successfully.', type: 'success' });
        setCode('');
        setName('');
        setDepartment('');
        setShowAddForm(false);
        fetchPrograms();
        if (onProgramsChanged) onProgramsChanged();
      } else {
        setMessage({ text: data.error || 'Failed to add program.', type: 'error' });
      }
    } catch {
      setMessage({ text: 'Network error adding program.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteItem) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/programs?id=${confirmDeleteItem.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        setMessage({ text: data.message || 'Program deleted.', type: 'success' });
        setPrograms((prev) => prev.filter((p) => p.id !== confirmDeleteItem.id));
        setConfirmDeleteItem(null);
        if (onProgramsChanged) onProgramsChanged();
      } else {
        setMessage({ text: data.error || 'Failed to delete program.', type: 'error' });
      }
    } catch {
      setMessage({ text: 'Network error deleting program.', type: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  const startEditing = (p: ProgramItem) => {
    setConfirmDeleteItem(null);
    setEditingId(p.id);
    setEditForm({ code: p.code, name: p.name, department: p.department });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId || !editForm.name.trim()) return;

    setSavingEdit(true);
    setMessage({ text: '', type: null });
    try {
      const res = await fetch('/api/programs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingId,
          code: editForm.code.trim(),
          name: editForm.name.trim(),
          department: editForm.department.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({ text: data.message || 'Program updated.', type: 'success' });
        setEditingId(null);
        fetchPrograms();
        if (onProgramsChanged) onProgramsChanged();
      } else {
        setMessage({ text: data.error || 'Failed to update program.', type: 'error' });
      }
    } catch {
      setMessage({ text: 'Network error updating program.', type: 'error' });
    } finally {
      setSavingEdit(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-[#faf6ed] border border-[#e8dbc5] w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-[#500b11] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-300/30 flex items-center justify-center text-amber-300">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">Academic Programs Management</h3>
              <p className="text-[11px] text-amber-200">Add or remove student degree programs & courses</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {message.text && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                message.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {message.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{message.text}</span>
            </div>
          )}

          {/* Action to show Add Form */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Active Programs ({programs.length})
            </span>
            <button
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#500b11] text-white text-xs font-bold hover:bg-[#680f17] transition-all shadow-sm"
            >
              <Plus className="w-3.5 h-3.5 text-amber-300" />
              <span>{showAddForm ? 'Cancel Form' : 'Add Program'}</span>
            </button>
          </div>

          {/* Add Program Form */}
          {showAddForm && (
            <form
              onSubmit={handleCreate}
              className="p-4 bg-white rounded-2xl border border-amber-300 shadow-sm space-y-3 animate-fadeIn"
            >
              <h4 className="text-xs font-bold text-[#500b11] uppercase tracking-wider">
                Add New Degree Program
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Program Code *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. BSCRIM, BSHM, BSA"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#500b11] uppercase font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    College / Department
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. College of Computer Studies"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#500b11]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Full Program Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bachelor of Science in Criminology"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#500b11]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !code.trim() || !name.trim()}
                  className="px-4 py-1.5 text-xs font-bold bg-[#500b11] text-white rounded-xl hover:bg-[#680f17] shadow-sm disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Save Program'}
                </button>
              </div>
            </form>
          )}

          {/* Delete Confirmation Banner */}
          {confirmDeleteItem && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl space-y-2.5">
              <div className="flex items-start gap-2 text-rose-900">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-bold">
                    Delete &ldquo;{confirmDeleteItem.name}&rdquo; ({confirmDeleteItem.code})?
                  </p>
                  {confirmDeleteItem.studentCount > 0 ? (
                    <p className="text-rose-700 mt-0.5">
                      Warning: {confirmDeleteItem.studentCount} enrolled student(s) are currently under this program.
                    </p>
                  ) : (
                    <p className="text-rose-700 mt-0.5">
                      This will also remove it from Sign Up and Admin Departments.
                    </p>
                  )}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteItem(null)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="px-3 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl disabled:opacity-60"
                >
                  {deleting ? 'Deleting...' : 'Yes, Delete'}
                </button>
              </div>
            </div>
          )}

          {/* Program list */}
          {loading ? (
            <div className="flex items-center justify-center p-8">
              <RefreshCw className="w-6 h-6 animate-spin text-[#500b11]" />
            </div>
          ) : programs.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-xs">
              No programs found. Click &quot;Add Program&quot; above to create one.
            </div>
          ) : (
            <div className="divide-y divide-[#ebdcc8] border border-[#ebdcc8] rounded-2xl bg-white/70 overflow-hidden">
              {programs.map((p) => (
                <div
                  key={p.id}
                  className="p-3.5 text-xs hover:bg-white transition-colors"
                >
                  {editingId === p.id ? (
                    <form onSubmit={handleSaveEdit} className="space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                            Code *
                          </label>
                          <input
                            type="text"
                            required
                            value={editForm.code}
                            onChange={(e) => setEditForm({ ...editForm, code: e.target.value.toUpperCase() })}
                            className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg font-mono uppercase"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                            College / Department
                          </label>
                          <input
                            type="text"
                            value={editForm.department}
                            onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                          Full Program Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={editForm.name}
                          onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                          className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3 py-1 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={savingEdit || !editForm.name.trim()}
                          className="px-3 py-1 text-xs font-bold bg-[#500b11] text-white rounded-lg hover:bg-[#680f17] disabled:opacity-50"
                        >
                          {savingEdit ? 'Saving...' : 'Save & Sync'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-extrabold text-sm text-[#500b11] bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            {p.code}
                          </span>
                          <span className="font-bold text-slate-900 truncate">{p.name}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500">
                          <span>{p.department}</span>
                          <span>&bull;</span>
                          <span className="font-semibold text-slate-700">
                            {p.studentCount} Student(s) Enrolled
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditing(p)}
                          className="p-2 rounded-lg text-slate-400 hover:text-[#500b11] hover:bg-amber-50 transition-colors"
                          title={`Edit program ${p.code}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteItem(p)}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title={`Delete program ${p.code}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-white/50 border-t border-[#e8dbc5] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-white bg-[#500b11] hover:bg-[#680f17] rounded-xl shadow-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
