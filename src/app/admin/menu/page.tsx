'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, Edit3, Save, Flame, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Pagination } from '@/components/admin/Pagination';

interface MenuItem {
  dbId?: number;
  name: string;
  price: string | null;
  description: string;
  isGf: boolean;
  spice: string | null;
}

interface MenuCategory {
  dbId?: number;
  id: string;
  eyebrow: string;
  title: string;
  meta: string;
  isBanquet: boolean;
  items: MenuItem[];
  banquetRows: Array<{ dbId?: number; course: string; dish: string; note: string | null }>;
}

export default function AdminMenuPage() {
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [catPage, setCatPage] = useState(1);
  const [dishPage, setDishPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [newCatTitle, setNewCatTitle] = useState('');
  const [newCatEyebrow, setNewCatEyebrow] = useState('');

  const [dishForm, setDishForm] = useState<{
    id?: number;
    name: string;
    price: string;
    description: string;
    isGf: boolean;
    spice: string;
  } | null>(null);

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  const loadMenu = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/menu/');
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  const activeCat = categories[selectedIdx];
  const catPerPage = 5;
  const pagedCategories = categories.slice((catPage - 1) * catPerPage, catPage * catPerPage);

  const dishPerPage = 6;
  const activeDishes = activeCat?.items || [];
  const pagedDishes = activeDishes.slice((dishPage - 1) * dishPerPage, dishPage * dishPerPage);
  const activeBanquet = activeCat?.banquetRows || [];
  const pagedBanquet = activeBanquet.slice((dishPage - 1) * dishPerPage, dishPage * dishPerPage);

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatTitle.trim()) return;
    const res = await fetch('/api/admin/menu/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'category', title: newCatTitle, eyebrow: newCatEyebrow }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify('err', data.error || 'Failed to add category');
      return;
    }
    setNewCatTitle('');
    setNewCatEyebrow('');
    notify('ok', 'Category added!');
    await loadMenu();
  }

  async function saveDish(e: React.FormEvent) {
    e.preventDefault();
    if (!dishForm || !activeCat?.dbId) return;
    const method = dishForm.id ? 'PUT' : 'POST';
    const res = await fetch('/api/admin/menu/', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...dishForm,
        categoryId: activeCat.dbId,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify('err', data.error || 'Failed to save dish');
      return;
    }
    notify('ok', dishForm.id ? 'Dish updated!' : 'Dish added!');
    setDishForm(null);
    await loadMenu();
  }

  async function deleteDish(id?: number) {
    if (!id || !confirm('Delete this dish from the menu?')) return;
    const res = await fetch(`/api/admin/menu/?id=${id}&kind=item`, { method: 'DELETE' });
    if (res.ok) {
      notify('ok', 'Dish deleted.');
      await loadMenu();
    } else {
      const d = await res.json();
      notify('err', d.error || 'Failed to delete dish');
    }
  }

  return (
    <div className="space-y-4">
      {toast && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold ${
            toast.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {toast.type === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          {toast.text}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Paginated Categories Sidebar */}
        <div className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs lg:col-span-4">
          <div>
            <h2 className="mb-3 px-1 text-xs font-bold uppercase tracking-wider text-neutral-500">
              Categories ({categories.length})
            </h2>
            <div className="space-y-1.5">
              {pagedCategories.map((cat, localIdx) => {
                const globalIdx = (catPage - 1) * catPerPage + localIdx;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedIdx(globalIdx);
                      setDishPage(1);
                      setDishForm(null);
                    }}
                    className={`w-full rounded-xl px-3.5 py-2.5 text-left text-sm transition ${
                      globalIdx === selectedIdx
                        ? 'bg-[#af872f] font-semibold text-white'
                        : 'bg-neutral-50 text-neutral-700 hover:bg-amber-50'
                    }`}
                  >
                    <div className="truncate">{cat.title}</div>
                    <div className={`text-[11px] ${globalIdx === selectedIdx ? 'text-amber-100' : 'text-neutral-400'}`}>
                      {cat.isBanquet ? `${cat.banquetRows.length} courses` : `${cat.items.length} dishes`}
                    </div>
                  </button>
                );
              })}
            </div>

            <Pagination
              page={catPage}
              totalItems={categories.length}
              perPage={catPerPage}
              onPageChange={setCatPage}
              label="categories"
            />
          </div>

          <form onSubmit={addCategory} className="mt-4 space-y-2 border-t border-neutral-100 pt-3">
            <p className="text-xs font-bold uppercase text-neutral-500">Add Category</p>
            <input
              type="text"
              placeholder="Title (e.g. Desserts)"
              value={newCatTitle}
              onChange={(e) => setNewCatTitle(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 px-3 py-1.5 text-xs"
            />
            <input
              type="text"
              placeholder="Eyebrow (optional)"
              value={newCatEyebrow}
              onChange={(e) => setNewCatEyebrow(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 px-3 py-1.5 text-xs"
            />
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-neutral-900 py-2 text-xs font-bold text-white hover:bg-[#af872f]"
            >
              <Plus className="h-3.5 w-3.5" /> Create Category
            </button>
          </form>
        </div>

        {/* Paginated Dishes Area */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs sm:p-5 lg:col-span-8">
          {loading ? (
            <p className="py-12 text-center text-sm text-neutral-500">Loading menu...</p>
          ) : !activeCat ? (
            <p className="py-12 text-center text-sm text-neutral-500">Select a category.</p>
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#af872f]">
                    {activeCat.eyebrow || 'Menu Section'}
                  </span>
                  <h2 className="text-lg font-bold text-neutral-900 sm:text-xl">{activeCat.title}</h2>
                </div>
                {!activeCat.isBanquet && (
                  <button
                    type="button"
                    onClick={() =>
                      setDishForm({ name: '', price: '', description: '', isGf: false, spice: '' })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#af872f] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#c79a39]"
                  >
                    <Plus className="h-4 w-4" /> Add Dish
                  </button>
                )}
              </div>

              {dishForm && (
                <form onSubmit={saveDish} className="mb-4 space-y-3 rounded-xl border border-amber-200 bg-[#fcfaf5] p-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      placeholder="Dish Name*"
                      value={dishForm.name}
                      onChange={(e) => setDishForm({ ...dishForm, name: e.target.value })}
                      className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm sm:col-span-2"
                    />
                    <input
                      type="text"
                      placeholder="Price (e.g. $18.90)"
                      value={dishForm.price}
                      onChange={(e) => setDishForm({ ...dishForm, price: e.target.value })}
                      className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Description..."
                    value={dishForm.description}
                    onChange={(e) => setDishForm({ ...dishForm, description: e.target.value })}
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={dishForm.isGf}
                        onChange={(e) => setDishForm({ ...dishForm, isGf: e.target.checked })}
                      />
                      *GF
                    </label>
                    <select
                      value={dishForm.spice}
                      onChange={(e) => setDishForm({ ...dishForm, spice: e.target.value })}
                      className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs"
                    >
                      <option value="">No Spice Tag</option>
                      <option value="mild">Mild</option>
                      <option value="med">Medium</option>
                      <option value="hot">Hot</option>
                    </select>
                    <div className="ml-auto flex gap-2">
                      <button
                        type="button"
                        onClick={() => setDishForm(null)}
                        className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#af872f] px-4 py-1.5 text-xs font-bold text-white"
                      >
                        <Save className="h-3.5 w-3.5" /> Save
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {activeCat.isBanquet ? (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {pagedBanquet.map((row, idx) => (
                      <div key={idx} className="rounded-xl border border-neutral-200 bg-[#fcfaf5] p-3.5">
                        <span className="text-xs font-bold uppercase text-[#af872f]">{row.course}</span>
                        <p className="font-bold text-neutral-900">{row.dish}</p>
                        {row.note && <p className="mt-1 line-clamp-2 text-xs text-neutral-600">{row.note}</p>}
                      </div>
                    ))}
                  </div>
                  <Pagination
                    page={dishPage}
                    totalItems={activeBanquet.length}
                    perPage={dishPerPage}
                    onPageChange={setDishPage}
                    label="courses"
                  />
                </>
              ) : (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {pagedDishes.map((item, idx) => (
                      <div key={item.dbId || idx} className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-[#fcfaf5] p-3.5">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-sm font-bold text-neutral-900">{item.name}</h4>
                            {item.price && <span className="text-sm font-bold text-[#af872f]">{item.price}</span>}
                          </div>
                          <div className="mt-1 flex gap-1.5">
                            {item.isGf && (
                              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">*GF</span>
                            )}
                            {item.spice && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-orange-800">
                                <Flame className="h-2.5 w-2.5" /> {item.spice}
                              </span>
                            )}
                          </div>
                          {item.description && (
                            <p className="mt-1.5 line-clamp-2 text-xs text-neutral-600">{item.description}</p>
                          )}
                        </div>

                        {item.dbId && (
                          <div className="mt-2.5 flex justify-end gap-2 border-t border-neutral-200/60 pt-2">
                            <button
                              type="button"
                              onClick={() =>
                                setDishForm({
                                  id: item.dbId,
                                  name: item.name,
                                  price: item.price || '',
                                  description: item.description,
                                  isGf: item.isGf,
                                  spice: item.spice || '',
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900"
                            >
                              <Edit3 className="h-3 w-3" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteDish(item.dbId)}
                              className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-600"
                            >
                              <Trash2 className="h-3 w-3" /> Delete
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <Pagination
                    page={dishPage}
                    totalItems={activeDishes.length}
                    perPage={dishPerPage}
                    onPageChange={setDishPage}
                    label="dishes"
                  />
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
