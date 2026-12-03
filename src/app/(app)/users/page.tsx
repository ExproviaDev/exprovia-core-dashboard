'use client';

import { useState } from 'react';
import { ROLE_LABEL } from '@/auth/nav';
import { useMe } from '@/auth/useMe';
import { DataTable } from '@/components/DataTable';
import { Badge, Button } from '@/components/ui';
import { fmtDate, initials } from '@/lib/format';
import { UserFormModal, type User } from './UserFormModal';

export default function UsersPage() {
  const me = useMe();
  // null = closed, 'new' = new user, User = edit that user
  const [editing, setEditing] = useState<User | 'new' | null>(null);

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Users</h1>
        <p className="text-ink-soft">
          People who can sign in to this dashboard. Click a person to change their details.
        </p>
      </header>

      <DataTable<User>
        path="/users"
        noun={['user', 'users']}
        searchPlaceholder="Search by name or email"
        onRowClick={(u) => setEditing(u)}
        rowLabel={(u) => `Edit ${u.name}`}
        emptyText="No users yet. Press “New user” to add the first one."
        toolbar={
          <Button variant="primary" onClick={() => setEditing('new')}>
            <span aria-hidden className="text-lg leading-none">
              +
            </span>
            New user
          </Button>
        }
        columns={[
          {
            key: 'name',
            label: 'Name',
            sortable: true,
            render: (u) => (
              <span className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent">
                  {initials(u.name)}
                </span>
                <span className="font-medium whitespace-nowrap">{u.name}</span>
                {u.id === me.data?.id && <Badge tone="blue">You</Badge>}
              </span>
            ),
          },
          {
            key: 'email',
            label: 'Email',
            sortable: true,
            render: (u) => <span className="whitespace-nowrap text-ink-soft">{u.email}</span>,
          },
          { key: 'role', label: 'Role', render: (u) => <Badge>{ROLE_LABEL[u.role]}</Badge> },
          {
            key: 'isActive',
            label: 'Status',
            render: (u) =>
              u.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="red">Turned off</Badge>,
          },
          {
            key: 'lastLoginAt',
            label: 'Last sign-in',
            sortable: true,
            render: (u) => (
              <span className="whitespace-nowrap text-ink-soft">
                {u.lastLoginAt ? fmtDate(u.lastLoginAt) : 'Never'}
              </span>
            ),
          },
          {
            key: 'createdAt',
            label: 'Added',
            sortable: true,
            render: (u) => <span className="whitespace-nowrap text-ink-soft">{fmtDate(u.createdAt)}</span>,
          },
        ]}
      />

      {editing && (
        <UserFormModal user={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}
