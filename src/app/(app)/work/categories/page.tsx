'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, inputClass, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { move } from '../../mappings/order';
import type { WorkCategory } from '../types';

export default function WorkCategoriesPage() {
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ['work-categories'],
    queryFn: () => api.get<WorkCategory[]>('/work-categories'),
  });
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [editing, setEditing] = useState<WorkCategory | null>(null);
  const save = useMutation({
    mutationFn: () =>
      api.post('/work-categories', { name, slug, position: list.data?.length ?? 0, status: 'published' }),
    onSuccess: () => {
      setName('');
      setSlug('');
      return qc.invalidateQueries({ queryKey: ['work-categories'] });
    },
    onError: (err) => showApiError(err),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.del(`/work-categories/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['work-categories'] }),
    onError: (err) => showApiError(err),
  });
  const update = useMutation({
    mutationFn: () =>
      api.patch(`/work-categories/${editing!.id}`, { name: editing!.name, slug: editing!.slug }),
    onSuccess: () => {
      setEditing(null);
      return qc.invalidateQueries({ queryKey: ['work-categories'] });
    },
    onError: (err) => showApiError(err),
  });
  const reorder = useMutation({
    mutationFn: (ids: string[]) => api.put('/work-categories/reorder', { ids }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['work-categories'] }),
    onError: (err) => showApiError(err),
  });
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-ink">Work categories</h1>
        <p className="text-ink-soft">
          Manage categories available to Work items. Each Work item has its own ordered tags.
        </p>
      </header>
      <form
        className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <input
          aria-label="Category name"
          className={inputClass}
          placeholder="Category name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSlug(
              e.target.value
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-|-$/g, ''),
            );
          }}
          required
        />
        <input
          aria-label="Category slug"
          className={`${inputClass} font-mono`}
          placeholder="category-slug"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          required
        />
        <Button type="submit" variant="primary" loading={save.isPending}>
          Add category
        </Button>
      </form>
      {list.isPending ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : list.isError ? (
        <p role="alert">Could not load Work categories.</p>
      ) : (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {list.data.map((c, index) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 p-4">
              {editing?.id === c.id ? (
                <>
                  <input
                    aria-label="Category name"
                    className={inputClass}
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  />
                  <input
                    aria-label="Category slug"
                    className={`${inputClass} font-mono`}
                    value={editing.slug}
                    onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  />
                  <Button onClick={() => update.mutate()} loading={update.isPending}>
                    Save
                  </Button>
                  <Button onClick={() => setEditing(null)}>Cancel</Button>
                </>
              ) : (
                <>
                  <span className="min-w-0 flex-1">
                    <strong>{c.name}</strong>
                    <span className="ml-2 font-mono text-xs text-ink-faint">{c.slug}</span>
                  </span>
                  <Button
                    aria-label={`Move ${c.name} up`}
                    disabled={index === 0 || reorder.isPending}
                    onClick={() =>
                      reorder.mutate(
                        move(
                          list.data.map((x) => x.id),
                          index,
                          index - 1,
                        ),
                      )
                    }
                  >
                    ↑
                  </Button>
                  <Button
                    aria-label={`Move ${c.name} down`}
                    disabled={index === list.data.length - 1 || reorder.isPending}
                    onClick={() =>
                      reorder.mutate(
                        move(
                          list.data.map((x) => x.id),
                          index,
                          index + 1,
                        ),
                      )
                    }
                  >
                    ↓
                  </Button>
                  <Button onClick={() => setEditing(c)}>Edit</Button>
                  <Button onClick={() => remove.mutate(c.id)} loading={remove.isPending}>
                    Delete
                  </Button>
                </>
              )}
            </li>
          ))}
          {!list.data.length && <li className="p-6 text-center text-ink-soft">No categories yet.</li>}
        </ul>
      )}
    </div>
  );
}
