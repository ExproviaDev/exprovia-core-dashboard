'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useFormContext } from 'react-hook-form';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { caseStudyPanel } from '@/schemas/service';
import type { CaseStudyEditor } from '../../case-studies/types';

/**
 * The Case study panel tab: picking a case study fills the boxes below from it (and turns the
 * panel on), so the admin sees the words and can change any of them before saving.
 * Only a pick by the admin fills them: opening the tab or undoing changes leaves them as they are.
 */
export function CaseStudyAutofill() {
  const { watch, setValue } = useFormContext();
  const qc = useQueryClient();
  useEffect(() => {
    const sub = watch((values, { name }) => {
      if (name !== 'main.proofCaseStudyId') return;
      const id = (values as { main?: { proofCaseStudyId?: string } }).main?.proofCaseStudyId;
      if (!id) return; // "None": keep what is written
      qc.fetchQuery({
        queryKey: ['case-study', id],
        queryFn: () => api.get<CaseStudyEditor>(`/case-studies/${id}`),
      })
        .then((cs) => {
          for (const [field, value] of Object.entries(caseStudyPanel(cs)))
            setValue(`main.${field}`, value, { shouldDirty: true });
          toast({ tone: 'green', message: `Filled from ${cs.client}. Change any box, then save.` });
        })
        .catch((err) => showApiError(err));
    });
    return () => sub.unsubscribe();
  }, [watch, setValue, qc]);
  return null;
}
