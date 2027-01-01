import { AdminShell, AdminWorkspace } from '@/components/admin'

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; branchId?: string }>
}) {
  const params = await searchParams
  return (
    <AdminShell>
      <AdminWorkspace
        page="appointments"
        initialStatus={params.status}
        initialBranchId={params.branchId}
      />
    </AdminShell>
  )
}
