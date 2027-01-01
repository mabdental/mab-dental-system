'use client'

import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, Check, Database, X } from 'lucide-react'
import { AdminDialog, requestJson, type PageKind } from './ui'
import { AppointmentDetailView, AppointmentsView, DashboardView, LogAppointmentDialog } from './appointments'
import { CalendarView } from './calendar'
import { PatientDetailView, PatientsView } from './patients'
import { BranchesView, ServicesView } from './catalog'
import { BillingView, InventoryView } from './operations'
import { ReportsView } from './reports'
import { SettingsView, StaffView } from './settings'

export { LoginScreen, AdminShell } from './shell'

type ScheduleDialogState = {
  appointmentId: string
  action: 'suggest' | 'reschedule'
  value: string
}

type ConfirmDialogState = {
  appointmentId: string
  action: string
}

export function AdminWorkspace({
  page,
  recordId,
  initialStatus,
  initialBranchId,
}: {
  page: PageKind
  recordId?: string
  initialStatus?: string
  initialBranchId?: string
}) {
  const [data, setData] = useState<Record<string, any> | null>(null)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [scheduleDialog, setScheduleDialog] = useState<ScheduleDialogState | null>(null)
  const [scheduleError, setScheduleError] = useState('')
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null)
  const [logOpen, setLogOpen] = useState(false)

  const reload = useCallback(async () => {
    setError('')
    try {
      if (page === 'dashboard') setData(await requestJson('/api/dashboard'))
      else if (page === 'appointments') setData(await requestJson('/api/appointments'))
      else if (page === 'appointment-detail' && recordId) setData(await requestJson('/api/appointments/' + recordId))
      else if (page === 'calendar') setData(await requestJson('/api/appointments'))
      else if (page === 'patients') setData(await requestJson('/api/patients'))
      else if (page === 'patient-detail' && recordId) setData(await requestJson('/api/patients/' + recordId))
      else if (page === 'services') setData(await requestJson('/api/services'))
      else if (page === 'branches') setData(await requestJson('/api/branches'))
      else if (page === 'billing') setData(await requestJson('/api/payments'))
      else if (page === 'inventory') setData(await requestJson('/api/inventory'))
      else if (page === 'reports') setData(await requestJson('/api/reports'))
      else if (page === 'staff') setData(await requestJson('/api/staff'))
      else setData({})
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load this workspace.')
    }
  }, [page, recordId, reloadKey])

  useEffect(() => {
    void reload()
  }, [reload])

  useEffect(() => {
    if (!['dashboard', 'appointments', 'calendar'].includes(page)) return
    const timer = window.setInterval(() => {
      void reload()
    }, 15000)
    return () => window.clearInterval(timer)
  }, [page, reload])

  function refresh(message?: string) {
    setActionError('')
    if (message) {
      setNotice(message)
      window.setTimeout(() => setNotice(''), 3500)
    }
    setReloadKey((value) => value + 1)
  }

  async function applyAppointmentAction(id: string, action: string) {
    setActionError('')
    try {
      await requestJson('/api/appointments/' + id, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })
      refresh('Appointment updated.')
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'Unable to update appointment.')
    }
  }

  async function appointmentAction(id: string, action: string) {
    if (action === 'suggest' || action === 'reschedule') {
      setScheduleError('')
      setScheduleDialog({ appointmentId: id, action, value: '' })
      return
    }
    if (['cancel', 'decline', 'no-show'].includes(action)) {
      setActionError('')
      setConfirmDialog({ appointmentId: id, action })
      return
    }
    await applyAppointmentAction(id, action)
  }

  async function confirmAppointmentAction() {
    if (!confirmDialog) return
    const current = confirmDialog
    setConfirmDialog(null)
    await applyAppointmentAction(current.appointmentId, current.action)
  }

  async function submitSchedule(event: React.FormEvent) {
    event.preventDefault()
    if (!scheduleDialog) return
    const proposed = new Date(scheduleDialog.value + ':00+08:00')
    if (!scheduleDialog.value || Number.isNaN(proposed.getTime())) {
      setScheduleError('Choose a valid local date and time.')
      return
    }
    setScheduleError('')
    try {
      await requestJson('/api/appointments/' + scheduleDialog.appointmentId, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: scheduleDialog.action, startAt: proposed.toISOString() }),
      })
      setScheduleDialog(null)
      refresh('Appointment updated.')
    } catch (caught) {
      setScheduleError(caught instanceof Error ? caught.message : 'Unable to update appointment.')
    }
  }

  if (error) {
    return (
      <div className="workspace-state">
        <div className="state-icon"><Database size={24} /></div>
        <h2>Could not load this view.</h2>
        <p>{error}</p>
        <button className="admin-button admin-button-primary" type="button" onClick={() => { setError(''); refresh() }}>
          Try again <ArrowRight size={16} />
        </button>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="workspace-state">
        <div className="spinner" />
        <p>Loading workspace…</p>
      </div>
    )
  }

  return (
    <>
      {notice && <div className="admin-toast" role="status"><Check size={16} /> {notice}</div>}
      {actionError && (
        <div className="admin-action-error" role="alert">
          <X size={16} />
          <span>{actionError}</span>
          <button type="button" aria-label="Dismiss error" onClick={() => setActionError('')}><X size={14} /></button>
        </div>
      )}

      {page === 'dashboard' && <DashboardView data={data} onAction={appointmentAction} onLogAppointment={() => setLogOpen(true)} />}
      {page === 'appointments' && (
        <AppointmentsView
          data={data}
          onAction={appointmentAction}
          onLogAppointment={() => setLogOpen(true)}
          initialStatus={initialStatus}
          initialBranchId={initialBranchId}
        />
      )}
      {page === 'appointment-detail' && <AppointmentDetailView data={data} onAction={appointmentAction} onRefresh={refresh} />}
      {page === 'calendar' && <CalendarView data={data} />}
      {page === 'patients' && <PatientsView data={data} />}
      {page === 'patient-detail' && <PatientDetailView data={data} onAction={appointmentAction} />}
      {page === 'services' && <ServicesView data={data} onRefresh={refresh} onError={setActionError} />}
      {page === 'branches' && <BranchesView data={data} onRefresh={refresh} />}
      {page === 'billing' && <BillingView data={data} />}
      {page === 'inventory' && <InventoryView data={data} onRefresh={refresh} />}
      {page === 'reports' && <ReportsView data={data} />}
      {page === 'staff' && <StaffView data={data} />}
      {page === 'settings' && <SettingsView />}

      {logOpen && <LogAppointmentDialog onClose={() => setLogOpen(false)} onCreated={(msg) => refresh(msg)} />}

      {scheduleDialog && (
        <AdminDialog
          title={scheduleDialog.action === 'suggest' ? 'Suggest a new time' : 'Reschedule appointment'}
          description="Choose the new local clinic date and time (Asia/Manila)."
          onClose={() => setScheduleDialog(null)}
        >
          <form className="modal-form" onSubmit={submitSchedule}>
            <label>
              New local date and time
              <input
                type="datetime-local"
                value={scheduleDialog.value}
                onChange={(event) => setScheduleDialog({ ...scheduleDialog, value: event.target.value })}
                required
              />
            </label>
            {scheduleError && <div className="admin-error" role="alert">{scheduleError}</div>}
            <div className="modal-actions">
              <button type="button" className="admin-button admin-button-quiet" onClick={() => setScheduleDialog(null)}>Cancel</button>
              <button type="submit" className="admin-button admin-button-primary">Save schedule</button>
            </div>
          </form>
        </AdminDialog>
      )}

      {confirmDialog && (
        <AdminDialog
          title={'Confirm ' + confirmDialog.action.replace('-', ' ')}
          description="This status change will be recorded in the appointment timeline."
          onClose={() => setConfirmDialog(null)}
        >
          <div className="modal-form">
            <p className="confirm-copy">
              Are you sure you want to {confirmDialog.action.replace('-', ' ')} this appointment?
            </p>
            <div className="modal-actions">
              <button type="button" className="admin-button admin-button-quiet" onClick={() => setConfirmDialog(null)}>Keep appointment</button>
              <button type="button" className="admin-button admin-button-primary" onClick={() => void confirmAppointmentAction()}>Continue</button>
            </div>
          </div>
        </AdminDialog>
      )}
    </>
  )
}
