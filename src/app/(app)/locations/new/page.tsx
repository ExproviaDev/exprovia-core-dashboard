'use client';

import { useSearchParams } from 'next/navigation';
import { LocationForm } from '../LocationForm';
import { isUuid } from '../types';

// /locations/new?serviceId=… — "New city page" from a filtered list picks that service already
export default function NewLocationPage() {
  const serviceId = useSearchParams().get('serviceId');
  const preset = isUuid(serviceId) ? serviceId! : undefined;
  return <LocationForm key={preset ?? ''} serviceId={preset} />;
}
