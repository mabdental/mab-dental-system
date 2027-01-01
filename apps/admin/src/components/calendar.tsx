'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { BRANCHES, BUSINESS } from '@mab/shared'
import { WorkspaceHeader, type AppointmentRecord } from './ui'

export function CalendarView({ data }: { data: Record<string, any> }) {
  const appointments = (data.appointments || []) as AppointmentRecord[]
  const [month, setMonth] = useState(() => new Date())
  const [branchId, setBranchId] = useState('ALL')

  const monthLabel = new Intl.DateTimeFormat('en-PH', {
    month: 'long',
    year: 'numeric',
    timeZone: BUSINESS.timezone,
  }).format(month)
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const start = new Date(first)
  start.setDate(first.getDate() - first.getDay())
  const cells = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    return date
  })
  const keyFor = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: BUSINESS.timezone })

  const scheduled = useMemo(
    () =>
      appointments.filter(
        (item) =>
          ['CONFIRMED', 'CHECKED_IN', 'IN_TREATMENT', 'RESCHEDULE_PROPOSED'].includes(item.status) &&
          (branchId === 'ALL' || item.branch?.id === branchId || item.branchId === branchId),
      ),
    [appointments, branchId],
  )

  const eventsByDay = useMemo(() => {
    const map = new Map<string, AppointmentRecord[]>()
    scheduled.forEach((item) => {
      const key = keyFor(new Date(item.confirmedStartAt || item.requestedStartAt))
      map.set(key, [...(map.get(key) || []), item])
    })
    return map
  }, [scheduled])

  function moveMonth(amount: number) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1))
  }

  return (
    <div>
      <WorkspaceHeader
        title="Clinic schedule."
        description="Scheduled visits grouped by Asia/Manila date. Click any event to open its record."
        action={
          <Link href="/appointments" className="admin-button admin-button-outline">
            Appointment inbox <ArrowRight size={15} />
          </Link>
        }
      />
      <section className="admin-card calendar-card">
        <div className="calendar-toolbar">
          <div>
            <button className="admin-button admin-button-outline" type="button" onClick={() => moveMonth(-1)} aria-label="Previous month">‹</button>
            <button className="admin-button admin-button-outline" type="button" onClick={() => setMonth(new Date())}>Today</button>
            <button className="admin-button admin-button-outline" type="button" onClick={() => moveMonth(1)} aria-label="Next month">›</button>
          </div>
          <h2>{monthLabel}</h2>
          <select value={branchId} onChange={(e) => setBranchId(e.target.value)} aria-label="Filter calendar by branch">
            <option value="ALL">All branches</option>
            {BRANCHES.map((branch) => (
              <option key={branch.id} value={branch.id}>{branch.shortName}</option>
            ))}
          </select>
          <span className="muted-copy">{scheduled.length} scheduled</span>
        </div>
        <div className="calendar-grid">
          {dayNames.map((day) => (
            <div className="calendar-weekday" key={day}>{day}</div>
          ))}
          {cells.map((date) => {
            const key = keyFor(date)
            const events = (eventsByDay.get(key) || []).sort(
              (a, b) =>
                new Date(a.confirmedStartAt || a.requestedStartAt).getTime() -
                new Date(b.confirmedStartAt || b.requestedStartAt).getTime(),
            )
            const inMonth = date.getMonth() === month.getMonth()
            return (
              <div className={'calendar-cell' + (inMonth ? '' : ' outside-month')} key={key}>
                <strong>{date.getDate()}</strong>
                <div>
                  {events.slice(0, 3).map((item) => (
                    <Link className="calendar-event" href={'/appointments/' + item.id} key={item.id}>
                      <time>
                        {new Intl.DateTimeFormat('en-PH', { timeStyle: 'short', timeZone: BUSINESS.timezone }).format(
                          new Date(item.confirmedStartAt || item.requestedStartAt),
                        )}
                      </time>
                      <span>{item.patient?.fullName || 'Patient'}</span>
                    </Link>
                  ))}
                  {events.length > 3 && <small className="calendar-more">+{events.length - 3} more</small>}
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
