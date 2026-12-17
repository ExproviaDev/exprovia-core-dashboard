'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { Drawer } from '@/components/Drawer';
import { ConfirmButton, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { slugify } from '@/schemas/common';
import { fromApi, toApi } from '@/schemas/serviceFields';
import { FieldsEditor } from '../../services/editor/FieldsEditor';
import type { WorkIntegrationGroup } from '../types';
import type { CatalogKind, CatalogRow } from './catalog';

type Values = Record<string, unknown>;

/** Add (row = null) or edit one catalog entry */
export function CatalogDrawer({
  kind,
  row,
  onClose,
}: {
  kind: CatalogKind;
  row: CatalogRow | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  // a technology's alternatives come with the one entry, not with the list
  const full = useQuery({
    queryKey: ['work-catalog', kind.path, row?.id],
    queryFn: () => api.get<CatalogRow>(`${kind.path}/${row!.id}`),
    enabled: !!row && kind.key === 'technologies',
  });
  const stages = useQuery({
    queryKey: ['work-catalog', '/work-integration-groups'],
    queryFn: () => api.get<WorkIntegrationGroup[]>('/work-integration-groups'),
    enabled: kind.key === 'plugins',
  });
  const source = kind.key === 'technologies' && row ? full.data : row;
  const values = useMemo(() => fromApi(kind.fields, source ?? {}), [kind.fields, source]);
  const form = useForm<Values>({ values });
  const { isDirty } = form.formState;
  const name = useWatch({ control: form.control, name: 'name' }) as string | undefined;

  // a new entry: the slug follows the name until it is typed in
  useEffect(() => {
    if (!row && !form.getFieldState('slug').isDirty) form.setValue('slug', slugify(name ?? '', 100));
  }, [name, row, form]);

  const done = async (message: string) => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['work-catalog'] }),
      qc.invalidateQueries({ queryKey: ['work'] }),
    ]);
    toast({ tone: 'green', message });
    onClose();
  };
  const save = useMutation({
    mutationFn: (v: Values) => {
      const body = toApi(kind.fields, v);
      return row
        ? api.patch<CatalogRow>(`${kind.path}/${row.id}`, body)
        : api.post<CatalogRow>(kind.path, body);
    },
    onSuccess: (saved) => done(row ? `${saved.name} was saved` : `${saved.name} was added`),
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409)
        return form.setError('slug', { message: `Another ${kind.noun[0]} already uses this slug` });
      showApiError(err, form.setError);
    },
  });
  const remove = useMutation({
    mutationFn: () => api.del(`${kind.path}/${row!.id}`),
    onSuccess: () => done(`${row?.name ?? 'It'} was deleted`),
    onError: (err) => showApiError(err),
  });

  const used = row ? kind.count(row) : 0;
  const options = {
    groupId: (stages.data ?? []).map((g) => ({
      value: g.id,
      label: g.stage ? `${g.stage}: ${g.name}` : g.name,
    })),
  };
  return (
    <Drawer
      title={row ? `Edit ${row.name}` : `New ${kind.noun[0]}`}
      dirty={isDirty}
      onClose={onClose}
      onSubmit={(e) => {
        form.clearErrors();
        form.handleSubmit((v) => save.mutate(v))(e);
      }}
      submitLabel={row ? 'Save changes' : `Add ${kind.noun[0]}`}
      saving={save.isPending}
      submitDisabled={!!row && !isDirty}
      footerStart={
        row &&
        (used > 0 ? (
          <p className="text-xs text-ink-faint">
            Picked on {used} {used === 1 ? 'project' : 'projects'}. Remove it there to delete it.
          </p>
        ) : (
          <ConfirmButton
            label={`Delete ${kind.noun[0]}`}
            message={
              kind.key === 'stages'
                ? `Delete ${row.name}? Its plugins move to More tools.`
                : `Delete ${row.name}? This cannot be undone.`
            }
            loading={remove.isPending}
            onConfirm={() => remove.mutate()}
          />
        ))
      }
    >
      {row && kind.key === 'technologies' && full.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      ) : (
        <FormProvider {...form}>
          <FieldsEditor fields={kind.fields} options={options} />
        </FormProvider>
      )}
    </Drawer>
  );
}
