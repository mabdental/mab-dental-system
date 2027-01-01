'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, Package } from 'lucide-react'
import { BRANCHES } from '@mab/shared'
import {
  AdminDialog,
  EmptyAdminState,
  MetricCard,
  StatusBadge,
  WorkspaceHeader,
  formatDate,
  formatMoney,
  requestJson,
} from './ui'

type MovementDialogState = {
  itemId: string
  itemName: string
  branchId: string
  type: 'IN' | 'OUT' | 'ADJUSTMENT'
  quantity: string
  reason: string
}

export function BillingView({ data }: { data: Record<string, any> }) {
  const payments = (data.payments || []) as {
    id: string
    amount: number
    paymentMethod: string
    status: string
    referenceNumber?: string
    paidAt?: string
    patient?: { fullName: string }
    branch?: { name: string }
  }[]
  const paidTotal = payments
    .filter((payment) => payment.status === 'PAID')
    .reduce((sum, payment) => sum + payment.amount, 0)

  return (
    <div>
      <WorkspaceHeader
        title="Recorded payments."
        description="Operational payment records only — no card numbers are stored."
        action={
          <Link href="/appointments" className="admin-button admin-button-primary">
            Record from appointment <ArrowRight size={15} />
          </Link>
        }
      />
      <div className="metric-grid billing-metric">
        <MetricCard label="Paid total" value={formatMoney(paidTotal)} detail="Paid status only" tone="green" />
        <MetricCard label="Transactions" value={payments.length} detail="All recorded statuses" />
      </div>
      <section className="admin-card table-card">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Patient</th>
                <th>Branch</th>
                <th>Amount</th>
                <th>Method / Ref</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td data-label="Patient">{payment.patient?.fullName || '—'}</td>
                  <td data-label="Branch">{payment.branch?.name || '—'}</td>
                  <td data-label="Amount"><strong>{formatMoney(payment.amount)}</strong></td>
                  <td data-label="Method / Ref">
                    <strong>{payment.paymentMethod}</strong>
                    <small>{payment.referenceNumber || 'No reference'}</small>
                  </td>
                  <td data-label="Status"><StatusBadge status={payment.status} /></td>
                  <td data-label="Date">{formatDate(payment.paidAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!payments.length && (
            <EmptyAdminState
              title="No payments recorded"
              text="Open any appointment detail view to record a visit payment."
            />
          )}
        </div>
      </section>
    </div>
  )
}

export function InventoryView({
  data,
  onRefresh,
}: {
  data: Record<string, any>
  onRefresh: (message?: string) => void
}) {
  const inventory = (data.inventory || []) as {
    id: string
    name: string
    unit: string
    reorderLevel: number
    sku?: string
    stock: { branchId: string; quantity: number; branch?: { name: string } }[]
  }[]
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [sku, setSku] = useState('')
  const [unit, setUnit] = useState('unit')
  const [reorderLevel, setReorderLevel] = useState('0')
  const [createError, setCreateError] = useState('')
  const [movementDialog, setMovementDialog] = useState<MovementDialogState | null>(null)
  const [movementError, setMovementError] = useState('')

  async function addItem(event: React.FormEvent) {
    event.preventDefault()
    setCreateError('')
    try {
      await requestJson('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          sku: sku.trim() || undefined,
          unit,
          reorderLevel: Number(reorderLevel) || 0,
        }),
      })
      setName('')
      setSku('')
      setReorderLevel('0')
      setShowForm(false)
      onRefresh('Inventory item created.')
    } catch (caught) {
      setCreateError(caught instanceof Error ? caught.message : 'Unable to create inventory item.')
    }
  }

  function openMovement(item: { id: string; name: string }, branchId: string, type: 'IN' | 'OUT' | 'ADJUSTMENT') {
    setMovementError('')
    setMovementDialog({
      itemId: item.id,
      itemName: item.name,
      branchId,
      type,
      quantity: '',
      reason: type === 'IN' ? 'Stock received' : type === 'OUT' ? 'Stock used' : 'Manual count adjustment',
    })
  }

  async function submitMovement(event: React.FormEvent) {
    event.preventDefault()
    if (!movementDialog) return
    const quantity = Number(movementDialog.quantity)
    const invalid = !Number.isFinite(quantity) || (movementDialog.type === 'ADJUSTMENT' ? quantity < 0 : quantity <= 0)
    if (invalid) {
      setMovementError(
        movementDialog.type === 'ADJUSTMENT'
          ? 'Enter a quantity of 0 or greater.'
          : 'Enter a positive quantity.',
      )
      return
    }
    if (!movementDialog.reason.trim()) {
      setMovementError('Enter a reason for this stock movement.')
      return
    }
    setMovementError('')
    try {
      await requestJson('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: movementDialog.itemId,
          branchId: movementDialog.branchId,
          type: movementDialog.type,
          quantity,
          reason: movementDialog.reason.trim(),
        }),
      })
      setMovementDialog(null)
      onRefresh('Stock movement recorded.')
    } catch (caught) {
      setMovementError(caught instanceof Error ? caught.message : 'Unable to record movement.')
    }
  }

  return (
    <>
      <div>
        <WorkspaceHeader
          title="Branch inventory."
          description="Track stock levels and record IN, OUT, or ADJUSTMENT movements across both branches."
          action={
            <button className="admin-button admin-button-primary" type="button" onClick={() => setShowForm((value) => !value)}>
              <Package size={15} /> Add item
            </button>
          }
        />

        {showForm && (
          <form className="admin-card inline-form" onSubmit={addItem}>
            <label>
              Item name
              <input value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
            <label>
              SKU (optional)
              <input value={sku} onChange={(e) => setSku(e.target.value)} placeholder="e.g. GLV-M" />
            </label>
            <label>
              Unit
              <input value={unit} onChange={(e) => setUnit(e.target.value)} required />
            </label>
            <label>
              Reorder level
              <input type="number" min="0" value={reorderLevel} onChange={(e) => setReorderLevel(e.target.value)} />
            </label>
            <button className="admin-button admin-button-primary" type="submit">Create item</button>
            {createError && <div className="admin-error field-full" role="alert">{createError}</div>}
          </form>
        )}

        <section className="admin-card table-card">
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  {BRANCHES.map((branch) => (
                    <th key={branch.id}>{branch.shortName}</th>
                  ))}
                  <th>Reorder</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {inventory.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Item">
                      <strong>{item.name}</strong>
                      <small>{item.sku || 'No SKU'} · per {item.unit}</small>
                    </td>
                    {BRANCHES.map((branch) => {
                      const stock = item.stock.find((value) => value.branchId === branch.id)?.quantity || 0
                      return (
                        <td data-label={branch.shortName} key={branch.id}>
                          <div className="stock-cell">
                            <div>
                              <strong className={stock <= item.reorderLevel ? 'stock-low' : ''}>{stock}</strong>
                              <small>{item.unit}</small>
                            </div>
                            <div className="stock-mini-actions">
                              <button
                                type="button"
                                className="icon-link"
                                onClick={() => openMovement(item, branch.id, 'IN')}
                                aria-label={`Stock in ${item.name} at ${branch.shortName}`}
                              >
                                +
                              </button>
                              <button
                                type="button"
                                className="icon-link"
                                onClick={() => openMovement(item, branch.id, 'OUT')}
                                aria-label={`Stock out ${item.name} at ${branch.shortName}`}
                              >
                                −
                              </button>
                            </div>
                          </div>
                        </td>
                      )
                    })}
                    <td data-label="Reorder">{item.reorderLevel}</td>
                    <td data-label="Actions">
                      <button
                        type="button"
                        className="admin-button admin-button-outline admin-button-small"
                        onClick={() => openMovement(item, BRANCHES[0].id, 'ADJUSTMENT')}
                      >
                        Adjust
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!inventory.length && (
              <EmptyAdminState
                title="Inventory is empty"
                text="Add an item to track stock across Valley 1 and BF Homes."
              />
            )}
          </div>
        </section>
      </div>

      {movementDialog && (
        <AdminDialog
          title={`Update stock · ${movementDialog.itemName}`}
          description="Select the branch, movement type, quantity, and reason."
          onClose={() => setMovementDialog(null)}
        >
          <form className="modal-form" onSubmit={submitMovement}>
            <div className="form-grid two">
              <label>
                Branch
                <select
                  value={movementDialog.branchId}
                  onChange={(e) => setMovementDialog({ ...movementDialog, branchId: e.target.value })}
                >
                  {BRANCHES.map((branch) => (
                    <option key={branch.id} value={branch.id}>{branch.name}</option>
                  ))}
                </select>
              </label>
              <label>
                Movement type
                <select
                  value={movementDialog.type}
                  onChange={(e) =>
                    setMovementDialog({ ...movementDialog, type: e.target.value as 'IN' | 'OUT' | 'ADJUSTMENT' })
                  }
                >
                  <option value="IN">Stock in (+)</option>
                  <option value="OUT">Stock out (−)</option>
                  <option value="ADJUSTMENT">Set exact count</option>
                </select>
              </label>
            </div>
            <label>
              {movementDialog.type === 'ADJUSTMENT' ? 'New exact count' : 'Quantity'}
              <input
                type="number"
                min={movementDialog.type === 'ADJUSTMENT' ? '0' : '0.01'}
                step="0.01"
                value={movementDialog.quantity}
                onChange={(e) => setMovementDialog({ ...movementDialog, quantity: e.target.value })}
                autoFocus
                required
              />
            </label>
            <label>
              Reason
              <input
                value={movementDialog.reason}
                onChange={(e) => setMovementDialog({ ...movementDialog, reason: e.target.value })}
                required
              />
            </label>
            {movementError && <div className="admin-error" role="alert">{movementError}</div>}
            <div className="modal-actions">
              <button type="button" className="admin-button admin-button-quiet" onClick={() => setMovementDialog(null)}>Cancel</button>
              <button type="submit" className="admin-button admin-button-primary">Save movement</button>
            </div>
          </form>
        </AdminDialog>
      )}
    </>
  )
}
